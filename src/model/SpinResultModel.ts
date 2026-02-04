import { GameState } from "../core/types";
import { GameStateModel } from "./GameStateModel";

export type SymbolId = string;

export interface WinLine {
  lineId: number;
  symbol: SymbolId;
  count: number;
  winAmount: number;
}

export interface SpinResult {
  reelStops: string[][];
  winLines: WinLine[];
  totalWin: number;
  multiplier: number;
}

export class SpinResultModel {
  private _reelStops: string[][] = [];
  private _winLines: WinLine[] = [];
  private _totalWin = 0;
  private _multiplier = 1;
  private _isWin = false;

  constructor(private gameState: GameStateModel) {}

  // ---- Getters ----
  get reelStops(): string[][] {
    return this._reelStops;
  }

  get winLines(): WinLine[] {
    return this._winLines;
  }

  get totalWin(): number {
    return this._totalWin;
  }

  get multiplier(): number {
    return this._multiplier;
  }

  get isWin(): boolean {
    return this._isWin;
  }

  // ---- Apply server result (Controller only) ----
  applyResult(payload: SpinResult) {
    if (this.gameState.state !== GameState.RESULT) return;

    this._reelStops = payload.reelStops;
    this._winLines = payload.winLines;
    this._totalWin = payload.totalWin;
    this._multiplier = payload.multiplier;
    this._isWin = payload.totalWin > 0;
  }

  // ---- Reset per spin ----
  reset() {
    this._reelStops = [];
    this._winLines = [];
    this._totalWin = 0;
    this._multiplier = 1;
    this._isWin = false;
  }
}
