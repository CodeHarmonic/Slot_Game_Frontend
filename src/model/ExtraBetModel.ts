/**
 * ExtraBetModel
 * ----------------
 * Tracks Extra Bet mode state.
 * When active, costs 50% more but guarantees minimum 2x multiplier
 * with increased chances of higher multipliers.
 */

export interface ExtraBetConfig {
  costMultiplier: number;  // e.g., 1.5 = +50% cost
}

export class ExtraBetModel {
  private _isActive = false;
  private _config: ExtraBetConfig;

  constructor(config: ExtraBetConfig = { costMultiplier: 1.5 }) {
    this._config = config;
  }

  get isActive(): boolean {
    return this._isActive;
  }

  get costMultiplier(): number {
    return this._config.costMultiplier;
  }

  /**
   * Toggle Extra Bet mode on/off
   */
  toggle(): void {
    this._isActive = !this._isActive;
    console.log(`[MODEL] ExtraBetModel.toggle() - Extra Bet is now ${this._isActive ? "ON" : "OFF"}`);
  }

  /**
   * Set Extra Bet mode directly
   */
  setActive(active: boolean): void {
    this._isActive = active;
    console.log(`[MODEL] ExtraBetModel.setActive(${active}) - Extra Bet is now ${this._isActive ? "ON" : "OFF"}`);
  }

  /**
   * Get the effective bet amount (base bet * cost multiplier if active)
   * This is what gets deducted from balance.
   */
  getEffectiveBet(baseBet: number): number {
    return this._isActive ? baseBet * this._config.costMultiplier : baseBet;
  }

  /**
   * Get the payout bet amount (always base bet).
   * Winnings are calculated on base bet, not the extra 50%.
   */
  getPayoutBet(baseBet: number): number {
    return baseBet;
  }
}
