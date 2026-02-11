import { GameState } from "../core/types";
import { GameStateModel } from "./GameStateModel";

export class PlayerModel {
    private _balance = 1000;
    private _bet = 10;
    private _lastWin = 0;

    constructor(private gameState: GameStateModel){}

    /** Getters */
    get balance(): number {
        return this._balance;
    }

    get bet(): number {
        return this._bet;
    }

    get lastWin(): number {
        return this._lastWin;
    }

    /** Bet Control */

    setBet(bet: number){
        if(this.gameState.state !== GameState.IDLE) return;
        this._bet = bet;
    }

    /** Rules */
    canSpin(): boolean {
        return (
            this.gameState.state === GameState.IDLE &&
            this._balance >= this._bet
        );
    }

    /** Mutations ( Controller only) */

    deductBet() {
        this._balance -= this._bet;
        this._lastWin = 0;
    }

    /**
     * Deduct a specific amount from balance (used for Extra Bet effective cost)
     */
    deductAmount(amount: number) {
        this._balance -= amount;
        this._lastWin = 0;
    }

    applyWin(amount: number) {
        this._lastWin = amount;
        this._balance += amount;
    }

    resetRound() {
        this._lastWin = 0;
    }


}