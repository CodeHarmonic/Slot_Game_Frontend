import { GameState, GameEvent } from "./types";
import { EventBus } from "./EventBus";

export class GameStateMachine {
    private state: GameState = GameState.IDLE;

    constructor(private bus: EventBus){}

    private transition(next:GameState){
        if(this.state === next) return;
        const prev = this.state;
        this.state = next;

        // State change captured by EventBus
        this.bus.emit(GameEvent.STATE_CHANGED, {prev, next});
    }
    // --- public API (used by Controller) ---
    
    getState(): GameState{
        return this.state;
    }

    spin(){
        if(this.state !== GameState.IDLE) return;
        this.transition(GameState.SPINNING);
        this.bus.emit(GameEvent.SPIN_STARTED);
    }

    applyResult(){
        if (this.state !== GameState.SPINNING) return;
        this.transition(GameState.RESULT);
        this.bus.emit(GameEvent.RESULT_RECEIVED);
    }
    
    reset(){
        if (this.state !== GameState.RESULT) return;
        this.transition(GameState.IDLE);
        this.bus.emit(GameEvent.RETURN_TO_IDLE);
    }
}


