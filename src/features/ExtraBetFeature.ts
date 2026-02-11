/**
 * ExtraBetFeature
 * ----------------
 * Extra Bet mode: +50% cost, guaranteed 2x+ multiplier.
 *
 * When active:
 * - Bet cost is multiplied by costMultiplier (default 1.5x)
 * - Multiplier reel excludes 1x symbol
 * - Minimum multiplier is 2x
 *
 * This feature demonstrates the Feature pattern:
 * - Self-contained state management
 * - Hooks into spin request/result
 * - Manages its own visual updates
 */

import { Container, Graphics, Text } from "pixi.js";
import type { BaseFeature, FeatureDeps, SpinRequest } from "../core/features/BaseFeature";
import { GameEvent } from "../core/types";

export interface ExtraBetConfig {
  costMultiplier: number;      // e.g., 1.5 = +50% cost
  multiplierPool: string[];    // Symbols allowed when active (excludes 1x)
}

export class ExtraBetFeature implements BaseFeature {
  readonly id = "extra-bet";
  readonly name = "Extra Bet";

  private _isEnabled = true;
  private _isActive = false;
  private config: ExtraBetConfig;

  // Dependencies (set in init)
  private deps!: FeatureDeps;

  // UI elements
  private toggleButton: Container | null = null;
  private labelText: Text | null = null;

  // Saved state for restore on toggle-off
  private savedMultiplierSymbols: string[] | null = null;

  // Callback for external UI updates (HUD)
  public onToggle: ((isActive: boolean) => void) | null = null;

  constructor(config: ExtraBetConfig) {
    this.config = config;
  }

  get isEnabled(): boolean {
    return this._isEnabled;
  }

  get isActive(): boolean {
    return this._isActive;
  }

  get costMultiplier(): number {
    return this.config.costMultiplier;
  }

  /**
   * Get effective bet amount (base * costMultiplier if active)
   */
  getEffectiveBet(baseBet: number): number {
    return this._isActive ? baseBet * this.config.costMultiplier : baseBet;
  }

  // ---- Lifecycle ----

  init(deps: FeatureDeps): void {
    this.deps = deps;

    // Clear saved symbols when spin starts
    deps.eventBus.on(GameEvent.SPIN_STARTED, () => {
      this.savedMultiplierSymbols = null;
    });

    console.log(`[ExtraBetFeature] Initialized with costMultiplier: ${this.config.costMultiplier}`);
  }

  attachUI(hudContainer: Container, _overlayContainer: Container): void {
    // Create toggle button
    this.toggleButton = this.createToggleButton();
    this.toggleButton.position.set(30, 0); // Position will be adjusted by HUD
    hudContainer.addChild(this.toggleButton);
  }

  private createToggleButton(): Container {
    const btn = new Container();

    // Background
    const bg = new Graphics()
      .beginFill(0x222244, 0.9)
      .lineStyle(1.5, 0x555566)
      .drawRoundedRect(-28, -16, 56, 32, 8)
      .endFill();
    btn.addChild(bg);
    (btn as any)._bg = bg;

    // "EX" label
    const exLabel = new Text("EX", {
      fontSize: 11,
      fontWeight: "bold",
      fill: 0xffd700,
      fontFamily: "Arial",
    });
    exLabel.anchor.set(0.5);
    exLabel.position.set(-10, -2);
    btn.addChild(exLabel);

    // ON/OFF indicator
    this.labelText = new Text("OFF", {
      fontSize: 8,
      fill: 0x888888,
      fontFamily: "Arial",
    });
    this.labelText.anchor.set(0.5);
    this.labelText.position.set(12, -2);
    btn.addChild(this.labelText);

    // Interaction
    btn.eventMode = "static";
    btn.cursor = "pointer";
    btn.on("pointertap", () => this.toggle());
    btn.on("pointerover", () => { btn.alpha = 0.8; });
    btn.on("pointerout", () => { btn.alpha = 1; });

    return btn;
  }

  // ---- Feature API ----

  /**
   * Toggle Extra Bet mode on/off
   */
  toggle(): void {
    // Only allow toggle in IDLE state
    if (this.deps.gameController.getState() !== "IDLE") {
      return;
    }

    const wasActive = this._isActive;
    this._isActive = !this._isActive;

    this.updateMultiplierReelVisual(wasActive);
    this.updateToggleVisual();

    console.log(`[ExtraBetFeature] Toggled: ${this._isActive ? "ON" : "OFF"}`);
    this.onToggle?.(this._isActive);
  }

  /**
   * Modify spin request to include extra bet flag
   */
  modifySpinRequest(request: SpinRequest): SpinRequest {
    return {
      ...request,
      extraBet: this._isActive,
    };
  }

  reset(): void {
    this.savedMultiplierSymbols = null;
  }

  destroy(): void {
    if (this.toggleButton) {
      this.toggleButton.destroy({ children: true });
      this.toggleButton = null;
    }
  }

  // ---- Internal ----

  private updateMultiplierReelVisual(wasActive: boolean): void {
    const { gameDef, scene } = this.deps;

    if (!gameDef.multiplier || !gameDef.extraBet) {
      return;
    }

    const multiplierReelIndex = gameDef.multiplier.reelIndex;
    const extraBetPool = this.config.multiplierPool;
    const fullPool = gameDef.reels[multiplierReelIndex].symbolPool;

    if (this._isActive && !wasActive) {
      // Turning ON: save current symbols before replacing
      this.savedMultiplierSymbols = scene.getReelSymbols(multiplierReelIndex);
      scene.updateReelSymbols(multiplierReelIndex, extraBetPool);
      scene.setReelSymbolPool(multiplierReelIndex, extraBetPool);

    } else if (!this._isActive && wasActive) {
      // Turning OFF: restore original symbols if saved
      if (this.savedMultiplierSymbols) {
        scene.setReelSymbols(multiplierReelIndex, this.savedMultiplierSymbols);
        this.savedMultiplierSymbols = null;
      }
      scene.setReelSymbolPool(multiplierReelIndex, fullPool);
    }
  }

  private updateToggleVisual(): void {
    if (!this.toggleButton || !this.labelText) return;

    this.labelText.text = this._isActive ? "ON" : "OFF";
    this.labelText.style.fill = this._isActive ? 0x00ff00 : 0x888888;

    const bg = (this.toggleButton as any)._bg as Graphics;
    if (bg) {
      bg.clear();
      if (this._isActive) {
        bg.beginFill(0x2a4a2a, 0.95);
        bg.lineStyle(1.5, 0x00ff00);
      } else {
        bg.beginFill(0x222244, 0.9);
        bg.lineStyle(1.5, 0x555566);
      }
      bg.drawRoundedRect(-28, -16, 56, 32, 8);
      bg.endFill();
    }
  }
}
