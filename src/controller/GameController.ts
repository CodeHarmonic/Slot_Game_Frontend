import { GameStateMachine } from "../core/GameStateMachine";
import { GameStateModel } from "../model/GameStateModel";
import { SpinResultModel } from "../model/SpinResultModel";
import { PlayerModel } from "../model/PlayerModel";
import { EventBus } from "../core/EventBus";
import { GameEvent } from "../core/types";
import { SocketService } from "../services/SocketService";
import { TimelineManager } from "../core/TimelineManager";

export class GameController {
    constructor(
        private state: GameStateMachine,
        private events: EventBus,
        private model: GameStateModel,
        private player: PlayerModel,
        private spinResult: SpinResultModel,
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

            // 1. Transition state from SPINNING to RESULT
            this.state.applyResult();

            // 2. Update models with result data
            this.model.applyResult(data);
            this.spinResult.applyResult(data);
            this.player.applyWin(data.totalWin ?? 0);

            console.log(`[CONTROLLER] Win: ${data.totalWin}, Multiplier: ${data.multiplier}x, Balance: ${this.player.balance}`);

            // 3. Stop the timeline with the result (drives reel stop animation)
            this.timelineManager.stopCurrent(data);

            // 4. After a brief moment, reset to IDLE
            setTimeout(() => {
                this.reset();
            }, 1000);
        });

        this.events.on(GameEvent.STATE_CHANGED, ({next})=>{
            this.model.setState(next);
        });
    }

    spin(){
        // 1. Ask Model (rules)
        if(!this.model.canSpin()) {
            console.log(`[CONTROLLER] Cannot spin (state: ${this.state.getState()}, balance: ${this.player.balance})`);
            return;
        }

        // 2. Deduct bet
        this.model.deductBet();
        this.player.deductBet();

        // 3. Reset previous result
        this.spinResult.reset();

        // 4. Request spin from backend via WebSocket
        this.socketService.requestSpin(this.model.bet);

        // 5. Drive flow - triggers STATE_CHANGED → SPINNING
        this.state.spin();
    }

    reset(){
        this.model.resetRound();
        this.player.resetRound();
        this.spinResult.reset();
        this.state.reset();
    }

    getState(){
        return this.state.getState();
    }
}
