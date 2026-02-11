/**
 * Main Entry Point
 * ----------------
 * Composition root for the slot game.
 *
 * Responsibilities:
 * - Initialize PixiJS application
 * - Load assets
 * - Create and wire all game components
 * - Register and initialize features
 * - Set up the game loop
 *
 * This file should remain thin — orchestration only.
 * Business logic belongs in controllers, models, features, and services.
 */

import { Application, Container } from "pixi.js";

// Core Systems
import { EventBus } from "./core/EventBus";
import { GameStateMachine } from "./core/GameStateMachine";
import { TimelineManager } from "./core/TimelineManager";
import { GameEvent } from "./core/types";
import type { GameServices, GameModels, HUDDeps } from "./core/GameServices";
import { FeatureRegistry } from "./core/features/FeatureRegistry";
import type { FeatureDeps } from "./core/features/BaseFeature";

// Controllers
import { GameController } from "./controller/GameController";

// Features
import { ExtraBetFeature } from "./features/ExtraBetFeature";
import { AutoSpinFeature } from "./features/AutoSpinFeature";

// Models
import { GameStateModel } from "./model/GameStateModel";
import { PlayerModel } from "./model/PlayerModel";
import { SpinResultModel } from "./model/SpinResultModel";

// Views
import { Scene } from "./view/Scene";
import { HUD } from "./view/ui/HUD";

// Timeline
import { SpinTimeline } from "./core/timelines/SpinTimeline";

// Services
import { SocketService } from "./services/SocketService";

// Assets
import { AssetLoader } from "./assets/AssetLoader";
import { LoadingScreen } from "./view/ui/LoadingScreen";

// Game Definition
import { fortuneGemsDef } from "./games/fortune-gems";
import { deriveLayout } from "./config/GameDefinition";
import { evaluateWins } from "./core/WinEvaluator";

(async () => {
  console.log("[MAIN] Starting Slot Game Application");

  // ======================
  // PIXI APPLICATION
  // ======================
  const app = new Application({ background: '#1099bb', resizeTo: window });
  document.getElementById("pixi-container")!.appendChild(app.renderer.view as HTMLCanvasElement);

  // ======================
  // ASSET LOADING
  // ======================
  const loadingScreen = new LoadingScreen();
  app.stage.addChild(loadingScreen);

  const assetLoader = new AssetLoader(fortuneGemsDef.manifest);

  try {
    await assetLoader.init();
    await assetLoader.loadBundles(fortuneGemsDef.coreBundles, (progress) => {
      loadingScreen.updateProgress(progress);
    });
  } catch (error) {
    console.error("[MAIN] Asset loading failed:", error);
    loadingScreen.updateText("Loading failed. Please refresh.");
  }

  app.stage.removeChild(loadingScreen);

  // ======================
  // CORE SYSTEMS
  // ======================
  const eventBus = new EventBus();
  const stateMachine = new GameStateMachine(eventBus);
  const timelineManager = new TimelineManager();

  // ======================
  // MODELS
  // ======================
  const gameStateModel = new GameStateModel();
  gameStateModel.setStateMachine(stateMachine); // Single source of truth for state
  const playerModel = new PlayerModel(gameStateModel);
  const spinResultModel = new SpinResultModel(gameStateModel);

  // ======================
  // SERVICES
  // ======================
  const socketService = new SocketService(eventBus, "http://localhost:3001");
  socketService.connect();

  // ======================
  // GROUP DEPENDENCIES
  // ======================
  const services: GameServices = {
    stateMachine,
    eventBus,
    timelineManager,
    socketService,
  };

  const models: GameModels = {
    gameState: gameStateModel,
    player: playerModel,
    spinResult: spinResultModel,
  };

  // ======================
  // SCENE (VIEW ROOT)
  // ======================
  const layout = deriveLayout(fortuneGemsDef);
  const scene = new Scene(fortuneGemsDef, layout, assetLoader);
  app.stage.addChild(scene);

  // ======================
  // CONTROLLER
  // ======================
  const gameController = new GameController(services, models);

  // ======================
  // FEATURE REGISTRY
  // ======================
  const featureRegistry = new FeatureRegistry();

  // Register features based on game config
  let extraBetFeature: ExtraBetFeature | null = null;
  if (fortuneGemsDef.extraBet) {
    extraBetFeature = new ExtraBetFeature(fortuneGemsDef.extraBet);
    featureRegistry.register(extraBetFeature);
  }

  const autoSpinFeature = new AutoSpinFeature();
  featureRegistry.register(autoSpinFeature);

  // Initialize all features
  const featureDeps: FeatureDeps = {
    eventBus,
    gameDef: fortuneGemsDef,
    scene,
    gameController,
  };
  featureRegistry.initAll(featureDeps);

  // Set additional model references for AutoSpinFeature
  autoSpinFeature.setModels(gameStateModel);

  // ======================
  // OVERLAY CONTAINER (for feature popups)
  // ======================
  const overlayContainer = new Container();
  app.stage.addChild(overlayContainer);

  // Position auto-spin panel
  const autoSpinPanel = autoSpinFeature.getPanel();
  if (autoSpinPanel) {
    autoSpinPanel.position.set(
      100 + (layout.totalWidth - 280) / 2,
      80 + (layout.visibleHeight - 280) / 2
    );
    overlayContainer.addChild(autoSpinPanel);
  }

  // ======================
  // WIN PRESENTATION
  // ======================
  scene.onReelsStopped = () => {
    // Use server-provided wins, or evaluate client-side as fallback
    let winLines = spinResultModel.winLines;
    let totalWin = spinResultModel.totalWin;
    let multiplier = spinResultModel.multiplier;

    if ((!winLines || winLines.length === 0) && spinResultModel.reelStops.length > 0) {
      const evaluated = evaluateWins(spinResultModel.reelStops, fortuneGemsDef, playerModel.bet);
      winLines = evaluated.winLines;
      totalWin = evaluated.totalWin;
      multiplier = evaluated.multiplier;
      if (totalWin > 0) {
        playerModel.applyWin(totalWin);
      }
    }

    const onSpinComplete = () => {
      gameController.reset();

      // Let AutoSpinFeature handle continuation
      autoSpinFeature.triggerNextSpin(
        totalWin,
        playerModel.balance,
        gameStateModel.canSpin()
      );
    };

    if (winLines.length > 0) {
      scene.showWin(winLines, fortuneGemsDef, () => {
        scene.clearWin();
        onSpinComplete();
      }, multiplier);
    } else {
      onSpinComplete();
    }
  };

  // ======================
  // EXTRA BET ADAPTER (for HUD)
  // ======================
  // Create an adapter that implements ExtraBetModel interface but delegates to ExtraBetFeature
  // This ensures isActive is always current (via getter, not static value)
  const extraBetAdapter = extraBetFeature ? {
    get isActive() { return extraBetFeature!.isActive; },
    get costMultiplier() { return extraBetFeature!.costMultiplier; },
    getEffectiveBet: (bet: number) => extraBetFeature!.getEffectiveBet(bet),
    getPayoutBet: (bet: number) => bet,
    toggle: () => extraBetFeature!.toggle(),
    setActive: (_active: boolean) => { /* ExtraBetFeature manages state internally */ },
  } : null;

  // ======================
  // HUD
  // ======================
  const hudDeps: HUDDeps = {
    models: {
      player: playerModel,
      gameState: gameStateModel,
      extraBet: extraBetAdapter as any,
    },
    callbacks: {
      onSpinClick: () => gameController.spin(),
      onBetChange: (newBet: number) => {
        playerModel.setBet(newBet);
        gameStateModel.setBet(newBet);
      },
    },
    assetLoader,
    width: layout.totalWidth,
  };
  const hud = new HUD(hudDeps);
  hud.position.set(100, 80 + layout.visibleHeight + 20);
  app.stage.addChild(hud);

  // ======================
  // WIRE FEATURE CALLBACKS TO HUD
  // ======================

  // Stop button - force stop reels when clicked during spinning
  hud.onStopClick = () => {
    // Only allow force stop if we have received a result from the server
    if (spinResultModel.reelStops.length > 0) {
      scene.forceStopSpin();
    }
  };

  // Auto-spin
  hud.onAutoSpinClick = () => autoSpinFeature.handleButtonClick();
  autoSpinFeature.onCountChange = (count) => hud.setAutoSpinCount(count);

  // Extra Bet
  if (extraBetFeature) {
    hud.onExtraBetToggle = () => {
      extraBetFeature!.toggle();
      hud.setExtraBetActive(extraBetFeature!.isActive);
    };

    // Share the adapter with GameController via models
    models.extraBet = extraBetAdapter as any;
  }

  // ======================
  // GAME LOOP
  // ======================
  app.ticker.add((dt) => {
    scene.update(dt);
    hud.update();
  });

  // ======================
  // EVENT LISTENERS
  // ======================
  eventBus.on(GameEvent.SPIN_STARTED, () => {
    timelineManager.play(new SpinTimeline(scene));
  });

  // ======================
  // BACKGROUND ASSET LOADING
  // ======================
  setTimeout(() => {
    fortuneGemsDef.backgroundBundles?.forEach((bundle) => {
      assetLoader.backgroundLoadBundle(bundle);
    });
  }, 3000);

  console.log("[MAIN] Game Ready");
  console.log(`[MAIN] Features registered: ${featureRegistry.getAll().map(f => f.id).join(", ")}`);
})();
