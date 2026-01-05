import { GameState } from "../core/types";

/**
 * GameStateModel
 * ----------------
 * Holds PURE game data & rules.
 * No events, no state transitions, no Pixi, no timelines.
 */

export class GameStateModel {
    private _state : GameState = GameState.IDLE;

    private _balance : number = 1000;
    private _bet : number = 10;
    
    private _lastResult : any = null;
    private _totalWin : number = 0;


    get state() : GameState {
        return this._state;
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

    setState(state: GameState){
        this._state = state;
    }

    canSpin(): boolean {
        return this._state === GameState.IDLE && this._balance >= this._bet;
    }

    deductBet(){
        this._balance -= this._bet;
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