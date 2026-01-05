import { GameStateMachine } from "../core/GameStateMachine";
import { GameStateModel } from "../model/GameStateModel";
import { EventBus } from "../core/EventBus";
import { GameEvent, GameState } from "../core/types";

export class GameController {
    constructor(
        private state: GameStateMachine,
        private events: EventBus, 
        private model : GameStateModel
    ){
        this.register();
    }

    private register(){
        this.events.on(GameEvent.SPIN_STARTED, ()=>{
            console.log("Spin Started in ");
        });

        this.events.on(GameEvent.RESULT_RECEIVED, ()=>{
            console.log("Result received");
        })
    }

    spin(){
        // 1 Ask Model (rules)
        if(!this.model.canSpin()) return;

        // 2 Update model ( data)
        this.model.deductBet();
        this.model.setState(GameState.SPINNING);

        // 3 Drive flow
        this.state.spin();
    }

    applyResult(){
        this.state.applyResult();
    }

    reset(){
        this.state.reset();
    }

    getState(){
        this.state.getState();
    }
}