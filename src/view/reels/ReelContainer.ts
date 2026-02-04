import { Container, Graphics } from "pixi.js";
import { Reel } from "./Reel";
import { ReelConfig } from "./ReelConfig";
import type { AssetLoader } from "../../assets/AssetLoader";
import type { GameDefinition, DerivedLayout, ReelLayout } from "../../config/GameDefinition";

/**
 * ReelContainer
 * ----------------
 * Manages all reels as a group.
 * Handles starting/stopping spins with staggered reel stops.
 *
 * Result format from server:
 *   reelStops: [["card_k","gem_blue","card_q"], [...], [...], ["mult_2x","mult_5x","mult_1x"]]
 *              top-mid-bot for each reel
 */
export class ReelContainer extends Container {
  private reels: Reel[] = [];
  private assetLoader: AssetLoader;
  private def: GameDefinition;
  private layout: DerivedLayout;
  private pendingResult: string[][] | null = null;
  private stopQueue: number[] = []; // reel indices to stop
  private stopTimer: ReturnType<typeof setTimeout> | null = null;
  private onAllStopped: (() => void) | null = null;

  constructor(def: GameDefinition, layout: DerivedLayout, assetLoader: AssetLoader) {
    super();
    this.def = def;
    this.layout = layout;
    this.assetLoader = assetLoader;
    this.createReels();
    this.addBackground();
  }

  private createReels(): void {
    const reelLayout: ReelLayout = {
      symbolWidth: this.def.symbolWidth,
      symbolHeight: this.def.symbolHeight,
      visibleRows: this.def.visibleRows,
      visibleHeight: this.layout.visibleHeight,
    };

    for (let i = 0; i < this.def.reelCount; i++) {
      const reel = new Reel(this.assetLoader, this.def.reels[i].symbolPool, reelLayout);
      reel.x = i * (this.layout.reelWidth + this.def.reelSpacing);
      this.reels.push(reel);
      this.addChild(reel);
    }
  }

  private addBackground(): void {
    const bg = new Graphics()
      .beginFill(0x1a1a2e, 0.9)
      .drawRoundedRect(-10, -10, this.layout.totalWidth + 20, this.layout.visibleHeight + 20, 12)
      .endFill();
    this.addChildAt(bg, 0);
  }

  // ---- Public API ----

  startSpin(): void {
    this.pendingResult = null;
    this.stopQueue = [];
    this.clearStopTimer();

    for (const reel of this.reels) {
      reel.startSpin();
    }
  }

  /**
   * Stop reels with server result, staggered left to right.
   * @param result - 2D array: result[reelIndex][rowIndex] = symbolId
   * @param onComplete - Called when all reels have stopped
   */
  stopSpin(result: string[][], onComplete?: () => void): void {
    this.pendingResult = result;
    this.onAllStopped = onComplete || null;

    // Build stop queue: left to right
    this.stopQueue = [];
    for (let i = 0; i < this.reels.length; i++) {
      this.stopQueue.push(i);
    }

    // Start stopping sequence
    this.stopNextReel();
  }

  /**
   * Set symbols directly without animation (for initial display).
   */
  setInitialSymbols(grid: string[][]): void {
    for (let i = 0; i < this.reels.length && i < grid.length; i++) {
      this.reels[i].setSymbols(grid[i]);
    }
  }

  /**
   * Get current visible symbol IDs for each reel.
   */
  getVisibleSymbols(): string[][] {
    // This would need to be implemented based on current reel state
    // For now, return empty
    return [];
  }

  isSpinning(): boolean {
    return this.reels.some((reel) => !reel.isIdle());
  }

  update(dt: number): void {
    for (const reel of this.reels) {
      reel.update(dt);
    }

    // Check if all reels stopped after a stop was requested
    if (this.pendingResult && this.stopQueue.length === 0) {
      const allIdle = this.reels.every((reel) => reel.isIdle());
      if (allIdle) {
        this.pendingResult = null;
        if (this.onAllStopped) {
          this.onAllStopped();
          this.onAllStopped = null;
        }
      }
    }
  }

  // ---- Stop Sequence ----

  private stopNextReel(): void {
    if (this.stopQueue.length === 0) return;

    const reelIndex = this.stopQueue.shift()!;
    const reel = this.reels[reelIndex];

    if (this.pendingResult && reelIndex < this.pendingResult.length) {
      reel.requestStop(this.pendingResult[reelIndex]);
    }

    // Schedule next reel stop
    if (this.stopQueue.length > 0) {
      this.stopTimer = setTimeout(() => {
        this.stopNextReel();
      }, ReelConfig.REEL_STOP_DELAY);
    }
  }

  private clearStopTimer(): void {
    if (this.stopTimer) {
      clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
  }

  destroy(): void {
    this.clearStopTimer();
    super.destroy({ children: true });
  }
}
