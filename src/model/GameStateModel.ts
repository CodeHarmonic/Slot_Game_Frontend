import { GameState } from "../core/types";
import type { GameStateMachine } from "../core/GameStateMachine";

/**
 * GameStateModel
 * ----------------
 * Holds game data & rules.
 *
 * State is delegated to GameStateMachine (single source of truth).
 * This model holds bet, balance, and result data.
 *
 * No events, no state transitions, no Pixi, no timelines.
 */

export class GameStateModel {
  // Reference to state machine (set via setStateMachine)
  private stateMachine: GameStateMachine | null = null;

  /** Mode flags */
  private _isAutoSpin = false;
  private _isFreeSpin = false;
  private _isBonusActive = false;

  private _balance: number = 1000;
  private _bet: number = 10;

  private _lastResult: any = null;
  private _totalWin: number = 0;

  /**
   * Set reference to state machine.
   * Must be called before using state-related methods.
   */
  setStateMachine(stateMachine: GameStateMachine): void {
    this.stateMachine = stateMachine;
  }

  /** Getters */

  /**
   * Get current game state from StateMachine (single source of truth)
   */
  get state(): GameState {
    return this.stateMachine?.getState() ?? GameState.IDLE;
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

  get balance(): number {
    return this._balance;
  }

  get bet(): number {
    return this._bet;
  }

  get lastResult(): any {
    return this._lastResult;
  }

  get totalWin(): number {
    return this._totalWin;
  }

  /** Setters */

  setAutoSpin(value: boolean): void {
    this._isAutoSpin = value;
  }

  setFreeSpin(value: boolean): void {
    this._isFreeSpin = value;
  }

  setBonusActive(value: boolean): void {
    this._isBonusActive = value;
  }

  setBet(bet: number): void {
    if (this.state !== GameState.IDLE) return;
    this._bet = bet;
  }

  /** Rules / Guards */

  canSpin(): boolean {
    const currentState = this.state;
    const canSpin = currentState === GameState.IDLE && this._balance >= this._bet;
    console.log(`[MODEL] GameStateModel.canSpin() - ${canSpin} (state: ${currentState}, balance: ${this._balance}, bet: ${this._bet})`);
    return canSpin;
  }

  canEnterBonus(): boolean {
    return this.state === GameState.RESULT;
  }

  resetRoundFlags(): void {
    this._isFreeSpin = false;
    this._isBonusActive = false;
  }

  deductBet(): void {
    const previousBalance = this._balance;
    this._balance -= this._bet;
    console.log(`[MODEL] GameStateModel.deductBet() - Deducted ${this._bet}: ${previousBalance} → ${this._balance}`);
  }

  applyResult(result: any): void {
    this._lastResult = result;
    this._totalWin = result?.totalWin ?? 0;
    this._balance += this._totalWin;
  }

  resetRound(): void {
    this._lastResult = null;
    this._totalWin = 0;
  }
}
