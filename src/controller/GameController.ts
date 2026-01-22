import { GameStateMachine } from "../core/GameStateMachine";
import { GameStateModel } from "../model/GameStateModel";
import { EventBus } from "../core/EventBus";
import { GameEvent } from "../core/types";
import { SocketService } from "../services/SocketService";
import { TimelineManager } from "../core/TimelineManager";

export class GameController {
    constructor(
        private state: GameStateMachine,
        private events: EventBus,
        private model : GameStateModel,
        private socketService: SocketService,
        private timelineManager: TimelineManager
    ){
        this.register();
    }

    private register(){
        this.events.on(GameEvent.SPIN_STARTED, ()=>{
            console.log("[CONTROLLER] GameController - Received SPIN_STARTED event");
        });

        this.events.on(GameEvent.RESULT_RECEIVED, (data)=>{
            console.log("[CONTROLLER] GameController - Received RESULT_RECEIVED event from socket with data:", data);

            // 1. Update Model with result data
            console.log(`[CONTROLLER] GameController - Updating model with result:`, data);
            this.model.applyResult(data);

            // 2. Transition state from SPINNING to RESULT
            console.log(`[CONTROLLER] GameController - Transitioning to RESULT state`);
            this.state.applyResult();

            // 3. Stop the timeline with the result
            console.log("[CONTROLLER] GameController - Stopping timeline with result");
            this.timelineManager.stopCurrent();

            // 4. After a brief moment, reset to IDLE
            setTimeout(() => {
                console.log("[CONTROLLER] GameController - Resetting to IDLE state");
                this.reset();
            }, 1000);
        });

        this.events.on(GameEvent.STATE_CHANGED, ({next})=>{
            console.log(`[CONTROLLER] GameController - Received STATE_CHANGED event, updating model to: ${next}`);
            this.model.setState(next);
        });
    }

    spin(){
        console.log(`[CONTROLLER] GameController.spin() - Received spin request at state: ${this.state.getState()}`);

        // 1 Ask Model (rules)
        if(!this.model.canSpin()) {
            console.log(`[CONTROLLER] GameController.spin() - Cannot spin, validation failed`);
            return;
        }

        // 2 Update model (data) - state will be set via STATE_CHANGED event
        this.model.deductBet();

        // 3 Request spin from backend via WebSocket
        console.log(`[CONTROLLER] GameController.spin() - Requesting spin from backend via socket`);
        this.socketService.requestSpin(this.model.bet);

        // 4 Drive flow - this triggers STATE_CHANGED which updates model
        console.log(`[CONTROLLER] GameController.spin() - Triggering state machine transition`);
        this.state.spin();
    }

    applyResult(result?: any){
        // Use result from socket, or mock data if not provided
        const resultData = result || {
            winAmount: 50
        };

        console.log(`[CONTROLLER] GameController.applyResult() - Applying result to model:`, resultData);

        // 1. Update Model with truth
        this.model.applyResult(resultData);

        // 2. Drive flow
        this.state.applyResult();
    }

    reset(){
        // 1. Reset model round data
        this.model.resetRound();

        // 2. Drive flow - this triggers STATE_CHANGED which updates model state
        this.state.reset();
    }

    getState(){
        this.state.getState();
    }
}