/**
 * AutoSpinFeature
 * ----------------
 * Automatic spin functionality with configurable stop conditions.
 *
 * Features:
 * - Preset spin counts (10, 25, 50, 100)
 * - Stop on any win
 * - Stop on win amount threshold
 * - Stop on balance below threshold
 *
 * This feature manages:
 * - AutoSpinPanel (configuration UI)
 * - Spin continuation logic
 * - HUD counter updates
 */

import { Container } from "pixi.js";
import type { BaseFeature, FeatureDeps } from "../core/features/BaseFeature";
import { AutoSpinPanel } from "../view/ui/AutoSpinPanel";
import type { AutoSpinConfig } from "../model/AutoSpinModel";
import type { GameStateModel } from "../model/GameStateModel";

export class AutoSpinFeature implements BaseFeature {
  readonly id = "auto-spin";
  readonly name = "Auto Spin";

  private _isEnabled = true;
  private _isActive = false;
  private _remainingSpins = 0;
  private config: AutoSpinConfig = {
    totalSpins: 0,
    stopOnWin: false,
    stopOnWinAmount: 0,
    stopOnBalanceBelow: 0,
  };

  // Dependencies (set in init)
  private deps!: FeatureDeps;
  private gameStateModel!: GameStateModel;

  // UI elements
  private panel: AutoSpinPanel | null = null;

  // Callbacks for HUD updates
  public onCountChange: ((remaining: number) => void) | null = null;
  public onAutoSpinClick: (() => void) | null = null;

  // Preset spin counts
  static readonly SPIN_PRESETS = [10, 25, 50, 100];

  constructor() {}

  get isEnabled(): boolean {
    return this._isEnabled;
  }

  get isActive(): boolean {
    return this._isActive;
  }

  get remainingSpins(): number {
    return this._remainingSpins;
  }

  // ---- Lifecycle ----

  init(deps: FeatureDeps): void {
    this.deps = deps;

    // Get models from main.ts - these will be passed separately
    // For now, we'll access them through the gameController's reset
    console.log(`[AutoSpinFeature] Initialized`);
  }

  /**
   * Set model references (called from main.ts after init)
   */
  setModels(gameStateModel: GameStateModel): void {
    this.gameStateModel = gameStateModel;
  }

  attachUI(_hudContainer: Container, overlayContainer: Container): void {
    // Create auto-spin panel (modal)
    this.panel = new AutoSpinPanel(280);
    this.panel.position.set(0, 0); // Will be positioned by caller
    overlayContainer.addChild(this.panel);

    // Wire panel start button
    this.panel.onStart = (config) => {
      this.start(config);
    };
  }

  // ---- Feature API ----

  /**
   * Handle HUD button click
   */
  handleButtonClick(): void {
    if (this._isActive) {
      // If running, stop it
      this.stop();
    } else if (this.gameStateModel?.state === "IDLE") {
      // If idle, show config panel
      this.panel?.show();
    }
  }

  /**
   * Start auto-spin with configuration
   */
  start(config: AutoSpinConfig): void {
    this.config = { ...config };
    this._remainingSpins = config.totalSpins;
    this._isActive = true;

    console.log(`[AutoSpinFeature] Started: ${config.totalSpins} spins`);
    this.onCountChange?.(this._remainingSpins);

    // Start first spin
    this.deps.gameController.spin();
  }

  /**
   * Stop auto-spin immediately
   */
  stop(): void {
    console.log("[AutoSpinFeature] Stopped");
    this._isActive = false;
    this._remainingSpins = 0;
    this.onCountChange?.(0);
  }

  /**
   * Called after each spin completes.
   * Note: Actual logic is in triggerNextSpin() which is called from main.ts
   * with the real win amount and balance.
   */
  onSpinComplete(): void {
    // Handled by triggerNextSpin() called from main.ts
  }

  /**
   * Check if auto-spin should continue after a spin.
   * Returns true if should continue.
   */
  checkContinue(winAmount: number, currentBalance: number): boolean {
    if (!this._isActive) return false;

    this._remainingSpins--;
    console.log(`[AutoSpinFeature] Remaining: ${this._remainingSpins}, win: ${winAmount}`);

    // Check stop conditions
    if (this._remainingSpins <= 0) {
      console.log("[AutoSpinFeature] Stopping: no spins remaining");
      this.stop();
      return false;
    }

    if (this.config.stopOnWin && winAmount > 0) {
      console.log("[AutoSpinFeature] Stopping: win detected");
      this.stop();
      return false;
    }

    if (this.config.stopOnWinAmount > 0 && winAmount >= this.config.stopOnWinAmount) {
      console.log(`[AutoSpinFeature] Stopping: win ${winAmount} >= ${this.config.stopOnWinAmount}`);
      this.stop();
      return false;
    }

    if (this.config.stopOnBalanceBelow > 0 && currentBalance < this.config.stopOnBalanceBelow) {
      console.log(`[AutoSpinFeature] Stopping: balance ${currentBalance} < ${this.config.stopOnBalanceBelow}`);
      this.stop();
      return false;
    }

    // Update counter
    this.onCountChange?.(this._remainingSpins);
    return true;
  }

  /**
   * Trigger next auto-spin if should continue.
   * Called from main.ts after win presentation.
   */
  triggerNextSpin(winAmount: number, currentBalance: number, canSpin: boolean): void {
    const shouldContinue = this.checkContinue(winAmount, currentBalance);

    if (shouldContinue && canSpin) {
      // Small delay before next spin
      setTimeout(() => {
        if (this._isActive) {
          this.deps.gameController.spin();
        }
      }, 500);
    }
  }

  reset(): void {
    // Don't reset auto-spin on each spin - only stop() does that
  }

  destroy(): void {
    if (this.panel) {
      this.panel.destroy({ children: true });
      this.panel = null;
    }
  }

  /**
   * Get the panel for positioning (called from main.ts)
   */
  getPanel(): AutoSpinPanel | null {
    return this.panel;
  }
}
