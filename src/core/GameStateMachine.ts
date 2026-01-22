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
        console.log(`[STATE] GameStateMachine.spin() - Validating state transition: current state is ${this.state}`);
        if(this.state !== GameState.IDLE) {
            console.log(`[STATE] GameStateMachine.spin() - Transition rejected, must be in IDLE state`);
            return;
        }
        console.log(`[STATE] GameStateMachine.spin() - Transitioning from ${this.state} to ${GameState.SPINNING}`);
        this.transition(GameState.SPINNING);
        console.log(`[STATE] GameStateMachine.spin() - State transition complete, now in ${this.state}`);
        console.log(`[STATE] GameStateMachine.spin() - Emitting ${GameEvent.SPIN_STARTED} event`);
        this.bus.emit(GameEvent.SPIN_STARTED);
    }

    applyResult(){
        console.log(`[STATE] GameStateMachine.applyResult() - Validating state transition: current state is ${this.state}`);
        if (this.state !== GameState.SPINNING) {
            console.log(`[STATE] GameStateMachine.applyResult() - Transition rejected, must be in SPINNING state`);
            return;
        }
        console.log(`[STATE] GameStateMachine.applyResult() - Transitioning from ${this.state} to ${GameState.RESULT}`);
        this.transition(GameState.RESULT);
        console.log(`[STATE] GameStateMachine.applyResult() - State transition complete, now in ${this.state}`);
        console.log(`[STATE] GameStateMachine.applyResult() - Emitting ${GameEvent.RESULT_RECEIVED} event`);
        this.bus.emit(GameEvent.RESULT_RECEIVED);
    }
    
    reset(){
        console.log(`[STATE] GameStateMachine.reset() - Validating state transition: current state is ${this.state}`);
        if (this.state !== GameState.RESULT) {
            console.log(`[STATE] GameStateMachine.reset() - Transition rejected, must be in RESULT state`);
            return;
        }
        console.log(`[STATE] GameStateMachine.reset() - Transitioning from ${this.state} to ${GameState.IDLE}`);
        this.transition(GameState.IDLE);
        console.log(`[STATE] GameStateMachine.reset() - State transition complete, now in ${this.state}`);
        console.log(`[STATE] GameStateMachine.reset() - Emitting ${GameEvent.RETURN_TO_IDLE} event`);
        this.bus.emit(GameEvent.RETURN_TO_IDLE);
    }
}


