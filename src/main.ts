import { Application, Assets, Sprite } from "pixi.js";
import { GameStateMachine } from "./core/GameStateMachine";
import { EventBus } from "./core/EventBus";
import { TimelineManager } from "./core/TimelineManager";
import { GameController } from "./controller/GameController";
import { SpinButton } from "./view/ui/SpinButton";
import { SpinTimeline } from "./core/timelines/SpinTimeline";
import { GameEvent, GameState } from "./core/types";
import { GameStateModel } from "./model/GameStateModel";

(async () => {
  // The application will create a renderer using WebGL, if possible,
  // with a fallback to a canvas render. It will also setup the ticker
  // and the root stage PIXI.Container
  const app = new Application({ background: '#1099bb', resizeTo: window });

  // The application will create a canvas element for you that you
  // can then insert into the DOM
  document.getElementById("pixi-container")!.appendChild(app.renderer.view as HTMLCanvasElement);

  /**
   * Core Systems
   */
  const eventBus = new EventBus();
  const stateMachine = new GameStateMachine(eventBus);
  const timelineManager = new TimelineManager();
  const gameStateModel = new GameStateModel();


  /**
   * Controller
   */
  const gameController = new GameController(
    stateMachine,
    eventBus,
    gameStateModel
  );

  /**
   * View / UI
   */

  const spinButton = new SpinButton(() =>{
    if(stateMachine.getState() === GameState.IDLE){
      console.log(`at view got the click event at state ${GameState.IDLE}`);
      console.log(`from here going to controller at state ${GameState.IDLE}, using the spin method provided by game controller`);
      gameController.spin();
      } else if( stateMachine.getState() === GameState.SPINNING){
      gameController.applyResult();
    } else {
      gameController.reset();
    }
  });
  spinButton.position.set(330, 500);
  app.stage.addChild(spinButton);


  /**
   * Event -> Timeline Binding
   */
  eventBus.on(GameEvent.SPIN_STARTED, ()=>{
    timelineManager.play(new SpinTimeline)
  });

  eventBus.on(GameEvent.RESULT_RECEIVED, ()=>{
    timelineManager.stopCurrent();
  });

  eventBus.on(GameEvent.RETURN_TO_IDLE, ()=>{
    console.log("ready for next spin!!");
  })


})();
