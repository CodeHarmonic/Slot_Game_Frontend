import { GameState } from "../core/types";

/**
 * GameStateModel
 * ----------------
 * Holds PURE game data & rules.
 * No events, no state transitions, no Pixi, no timelines.
 */

export class GameStateModel {
    /** Game Phase */
    private _state : GameState = GameState.IDLE;

    /** Mode flags */
    private _isAutoSpin = false;
    private _isFreeSpin = false;
    private _isBonusActive = false;

    private _balance : number = 1000;
    private _bet : number = 10;
    
    private _lastResult : any = null;
    private _totalWin : number = 0;

    /** Getters */
    get state() : GameState {
        return this._state;
    }

    get isAutoSpin(): boolean {
        return this._isAutoSpin;
    }

    get isFreeSpin(): boolean {
        return this._isFreeSpin;
    }

    get isBonusActive(): boolean {
        return this._isBonusActive;
    }

    get balance() : number {
        return this._balance;
    }

    get bet(): number{
        return this._bet;
    }

    get lastResult() : any {
        return this._lastResult;
    }

    get totalWin() : number {
        return this._totalWin;
    }

    /** Setters ( Controller uses these) */

    setState(state: GameState){
        console.log(`[MODEL] GameStateModel.setState() - Updating state from ${this._state} to ${state}`);
        this._state = state;
    }

    setAutoSpin(value: boolean) {
        this._isAutoSpin = value;
    }

    setFreeSpin(value: boolean) {
        this._isFreeSpin = value;
    }

    setBonusActive(value: boolean) {
        this._isBonusActive = value;
    }

    /** Rules / Guards */
    canSpin(): boolean {
        const canSpin = this._state === GameState.IDLE && this._balance >= this._bet;
        console.log(`[MODEL] GameStateModel.canSpin() - Validation check: ${canSpin} (state: ${this._state}, balance: ${this._balance}, bet: ${this._bet})`);
        return canSpin;
    }

    canEnterBonus(): boolean {
        return this._state === GameState.RESULT;
    }

    resetRoundFlags() {
        this._isFreeSpin = false;
        this._isBonusActive = false;
    }
    deductBet(){
        const previousBalance = this._balance;
        this._balance -= this._bet;
        console.log(`[MODEL] GameStateModel.deductBet() - Deducted ${this._bet} from balance: ${previousBalance} → ${this._balance}`);
    }

    applyResult(result : any){
        this._lastResult = result;
        this._totalWin = result?.winAmount ?? 0;
        this._balance += this._totalWin;
    }

    resetRound(){
        this._lastResult = null;
        this._totalWin = 0;
    }
}