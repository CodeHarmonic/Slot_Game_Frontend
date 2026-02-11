/**
 * AutoSpinModel
 * ----------------
 * Tracks auto-spin state: remaining spins, stop conditions, and active status.
 */

export interface AutoSpinConfig {
  totalSpins: number;
  stopOnWin: boolean;
  stopOnWinAmount: number;      // Stop if single win >= this amount (0 = disabled)
  stopOnBalanceBelow: number;   // Stop if balance drops below this (0 = disabled)
}

export class AutoSpinModel {
  private _isActive = false;
  private _remainingSpins = 0;
  private _config: AutoSpinConfig = {
    totalSpins: 0,
    stopOnWin: false,
    stopOnWinAmount: 0,
    stopOnBalanceBelow: 0,
  };

  // Preset spin counts for the UI
  static readonly SPIN_PRESETS = [10, 25, 50, 100];

  get isActive(): boolean {
    return this._isActive;
  }

  get remainingSpins(): number {
    return this._remainingSpins;
  }

  get config(): AutoSpinConfig {
    return { ...this._config };
  }

  /**
   * Start auto-spin with the given configuration.
   */
  start(config: AutoSpinConfig): void {
    this._config = { ...config };
    this._remainingSpins = config.totalSpins;
    this._isActive = true;
    console.log(`[MODEL] AutoSpinModel.start() - Starting ${config.totalSpins} auto-spins`);
  }

  /**
   * Called after each spin completes. Returns true if auto-spin should continue.
   */
  onSpinComplete(winAmount: number, currentBalance: number): boolean {
    if (!this._isActive) return false;

    this._remainingSpins--;
    console.log(`[MODEL] AutoSpinModel.onSpinComplete() - Remaining: ${this._remainingSpins}, win: ${winAmount}`);

    // Check stop conditions
    if (this._remainingSpins <= 0) {
      console.log("[MODEL] AutoSpinModel - Stopping: no spins remaining");
      this.stop();
      return false;
    }

    if (this._config.stopOnWin && winAmount > 0) {
      console.log("[MODEL] AutoSpinModel - Stopping: win detected (stopOnWin enabled)");
      this.stop();
      return false;
    }

    if (this._config.stopOnWinAmount > 0 && winAmount >= this._config.stopOnWinAmount) {
      console.log(`[MODEL] AutoSpinModel - Stopping: win ${winAmount} >= threshold ${this._config.stopOnWinAmount}`);
      this.stop();
      return false;
    }

    if (this._config.stopOnBalanceBelow > 0 && currentBalance < this._config.stopOnBalanceBelow) {
      console.log(`[MODEL] AutoSpinModel - Stopping: balance ${currentBalance} < threshold ${this._config.stopOnBalanceBelow}`);
      this.stop();
      return false;
    }

    return true;
  }

  /**
   * Stop auto-spin immediately.
   */
  stop(): void {
    console.log("[MODEL] AutoSpinModel.stop() - Auto-spin stopped");
    this._isActive = false;
    this._remainingSpins = 0;
  }
}
