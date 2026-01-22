import { Application } from "pixi.js";

import { EventBus } from "./core/EventBus";
import { GameStateMachine } from "./core/GameStateMachine";
import { TimelineManager } from "./core/TimelineManager";
import { GameEvent } from "./core/types";

import { GameController } from "./controller/GameController";
import { GameStateModel } from "./model/GameStateModel";

import { PlayerModel } from "./model/PlayerModel";
import { SpinResultModel } from "./model/SpinResultModel";

import { Scene } from "./view/Scene";
import { SpinTimeline } from "./core/timelines/SpinTimeline";
import { SocketService } from "./services/SocketService";

(async () => {
  // The application will create a renderer using WebGL, if possible,
  // with a fallback to a canvas render. It will also setup the ticker
  // and the root stage PIXI.Container
  const app = new Application({ background: '#1099bb', resizeTo: window });

  // The application will create a canvas element for you that you
  // can then insert into the DOM
  document.getElementById("pixi-container")!.appendChild(app.renderer.view as HTMLCanvasElement);

// --------------------
  // CORE SYSTEMS
  // --------------------
  const eventBus = new EventBus();
  const stateMachine = new GameStateMachine(eventBus);
  const timelineManager = new TimelineManager();
  const gameStateModel = new GameStateModel();

  // --------------------
  // SERVICES
  // --------------------
  const socketService = new SocketService(eventBus, "http://localhost:3001");

  // Connect to backend server
  console.log("[MAIN] Connecting to backend server...");
  socketService.connect();

  // --------------------
  // CONTROLLER
  // --------------------
  const gameController = new GameController(
    stateMachine,
    eventBus,
    gameStateModel,
    socketService,
    timelineManager
  );

  // --------------------
  // SCENE (VIEW ROOT)
  // --------------------
  const scene = new Scene(() => {
    console.log("[MAIN] Scene callback - Forwarding spin click to GameController");
    gameController.spin();
  });

  app.stage.addChild(scene);

  // --------------------
  // UPDATE LOOP (Reel animation)
  // --------------------
  app.ticker.add(() => {
    scene.update?.(); // if you expose update()
  });

  // --------------------
  // EVENT → TIMELINE
  // --------------------
  eventBus.on(GameEvent.SPIN_STARTED, () => {
    console.log("[MAIN] Event listener - Received SPIN_STARTED event, creating and playing SpinTimeline");
    timelineManager.play(new SpinTimeline(scene));
  });



})();
