import { Application } from "pixi.js";

import { EventBus } from "./core/EventBus";
import { GameStateMachine } from "./core/GameStateMachine";
import { TimelineManager } from "./core/TimelineManager";
import { GameEvent } from "./core/types";

import { GameController } from "./controller/GameController";
import { GameStateModel } from "./model/GameStateModel";

import { Scene } from "./view/Scene";
import { SpinTimeline } from "./core/timelines/SpinTimeline";
import { SocketService } from "./services/SocketService";

// Asset Management
import { AssetLoader } from "./assets/AssetLoader";
import { defaultManifest } from "./assets/AssetManifest";
import { LoadingScreen } from "./view/ui/LoadingScreen";

(async () => {
  console.log("[MAIN] ====================================");
  console.log("[MAIN] Starting Slot Game Application");
  console.log("[MAIN] ====================================");

  // --------------------
  // PIXI APPLICATION
  // --------------------
  console.log("[MAIN] Creating PixiJS Application...");
  const app = new Application({ background: '#1099bb', resizeTo: window });
  document.getElementById("pixi-container")!.appendChild(app.renderer.view as HTMLCanvasElement);
  console.log("[MAIN] PixiJS Application created and mounted to DOM");

  // --------------------
  // ASSET LOADING PHASE
  // --------------------
  console.log("[MAIN] ====================================");
  console.log("[MAIN] ASSET LOADING PHASE");
  console.log("[MAIN] ====================================");

  // Create and show loading screen
  console.log("[MAIN] Creating LoadingScreen...");
  const loadingScreen = new LoadingScreen();
  app.stage.addChild(loadingScreen);
  console.log("[MAIN] LoadingScreen added to stage");

  // Initialize asset loader
  console.log("[MAIN] Initializing AssetLoader with manifest...");
  const assetLoader = new AssetLoader(defaultManifest);

  try {
    await assetLoader.init();
    console.log("[MAIN] AssetLoader initialized successfully");

    // Load core bundles with progress tracking
    console.log("[MAIN] Loading core asset bundles...");
    const coreBundles = ["ui-buttons-spin", "ui-meters"];

    await assetLoader.loadBundles(coreBundles, (progress) => {
      loadingScreen.updateProgress(progress);
    });

    console.log("[MAIN] Core asset bundles loaded successfully");
  } catch (error) {
    console.error("[MAIN] Asset loading failed:", error);
    loadingScreen.updateText("Loading failed. Please refresh.");
    // Continue anyway for development (assets may not exist yet)
  }

  // Remove loading screen
  console.log("[MAIN] Removing LoadingScreen from stage");
  app.stage.removeChild(loadingScreen);

  console.log("[MAIN] ====================================");
  console.log("[MAIN] GAME INITIALIZATION PHASE");
  console.log("[MAIN] ====================================");

  // --------------------
  // CORE SYSTEMS
  // --------------------
  console.log("[MAIN] Creating core systems...");
  const eventBus = new EventBus();
  const stateMachine = new GameStateMachine(eventBus);
  const timelineManager = new TimelineManager();
  const gameStateModel = new GameStateModel();
  console.log("[MAIN] Core systems created: EventBus, GameStateMachine, TimelineManager, GameStateModel");

  // --------------------
  // SERVICES
  // --------------------
  console.log("[MAIN] Creating services...");
  const socketService = new SocketService(eventBus, "http://localhost:3001");
  console.log("[MAIN] Connecting to backend server...");
  socketService.connect();

  // --------------------
  // CONTROLLER
  // --------------------
  console.log("[MAIN] Creating GameController...");
  const gameController = new GameController(
    stateMachine,
    eventBus,
    gameStateModel,
    socketService,
    timelineManager
  );
  console.log("[MAIN] GameController created and registered event listeners");

  // --------------------
  // SCENE (VIEW ROOT)
  // --------------------
  console.log("[MAIN] Creating Scene with AssetLoader...");
  const scene = new Scene(
    () => {
      console.log("[MAIN] Scene callback - Forwarding spin click to GameController");
      gameController.spin();
    },
    assetLoader
  );
  app.stage.addChild(scene);
  console.log("[MAIN] Scene added to stage");

  // --------------------
  // UPDATE LOOP (Reel animation)
  // --------------------
  app.ticker.add(() => {
    scene.update?.();
  });

  // --------------------
  // EVENT → TIMELINE
  // --------------------
  eventBus.on(GameEvent.SPIN_STARTED, () => {
    console.log("[MAIN] Event listener - Received SPIN_STARTED event, creating and playing SpinTimeline");
    timelineManager.play(new SpinTimeline(scene));
  });

  // --------------------
  // BACKGROUND ASSET LOADING
  // --------------------
  console.log("[MAIN] Scheduling background asset loading...");
  setTimeout(() => {
    console.log("[MAIN] Background loading additional assets...");
    assetLoader.backgroundLoadBundle("ui-panels-settings");
    assetLoader.backgroundLoadBundle("ui-popups-bonus");
    assetLoader.backgroundLoadBundle("ui-popups-errors");
  }, 3000);

  console.log("[MAIN] ====================================");
  console.log("[MAIN] GAME READY - Waiting for user input");
  console.log("[MAIN] ====================================");

})();
