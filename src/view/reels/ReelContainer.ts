import { Container, Graphics } from "pixi.js";
import { Reel } from "./Reel";
import { ReelConfig } from "./ReelConfig";
import { WinLineOverlay } from "./WinLineOverlay";
import { SymbolAnimator } from "./SymbolAnimator";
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
  private winLineOverlay: WinLineOverlay;
  private symbolAnimator: SymbolAnimator;

  constructor(def: GameDefinition, layout: DerivedLayout, assetLoader: AssetLoader) {
    super();
    this.def = def;
    this.layout = layout;
    this.assetLoader = assetLoader;
    this.symbolAnimator = new SymbolAnimator(assetLoader);
    this.createReels();
    this.addBackground();

    // Win line overlay sits on top of reels
    this.winLineOverlay = new WinLineOverlay(
      layout,
      def.symbolWidth,
      def.symbolHeight
    );
    this.addChild(this.winLineOverlay);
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
    return this.reels.map(reel => {
      const col: string[] = [];
      for (let r = 0; r < this.def.visibleRows; r++) {
        col.push(reel.getVisibleSymbol(r)?.getSymbolId() ?? "");
      }
      return col;
    });
  }

  /**
   * Get visible symbol IDs for a specific reel.
   */
  getReelSymbols(reelIndex: number): string[] {
    const reel = this.reels[reelIndex];
    if (!reel) return [];

    const symbols: string[] = [];
    for (let r = 0; r < this.def.visibleRows; r++) {
      symbols.push(reel.getVisibleSymbol(r)?.getSymbolId() ?? "");
    }
    return symbols;
  }

  /**
   * Set visible symbols for a specific reel directly.
   */
  setReelSymbols(reelIndex: number, symbols: string[]): void {
    this.reels[reelIndex]?.setSymbols(symbols);
  }

  /** Highlight specific grid positions and play win animations */
  highlightPositions(positions: { reel: number; row: number }[]): void {
    for (const { reel, row } of positions) {
      const symbol = this.reels[reel]?.getVisibleSymbol(row);
      if (!symbol) continue;
      symbol.highlight();

      // Play Spine win animation if available for this symbol
      const symbolId = symbol.getSymbolId();
      this.symbolAnimator.playWin(
        symbolId,
        symbol,
        this.def.symbolWidth,
        this.def.symbolHeight,
      );
    }
  }

  /** Dim all visible symbols */
  dimAll(): void {
    for (const reel of this.reels) {
      for (let r = 0; r < this.def.visibleRows; r++) {
        reel.getVisibleSymbol(r)?.dim();
      }
    }
  }

  /** Reset all visual effects and stop win animations */
  resetEffects(): void {
    this.symbolAnimator.stopAll();
    for (const reel of this.reels) {
      for (let r = 0; r < this.def.visibleRows; r++) {
        reel.getVisibleSymbol(r)?.resetEffects();
      }
    }
    this.winLineOverlay.clear();
  }

  /** Show a win line across the reels */
  showWinLine(payLine: number[], lineId: number): void {
    const reelCount = this.def.multiplier ? this.def.multiplier.reelIndex : this.def.reelCount;
    this.winLineOverlay.showLine(payLine, lineId, reelCount);
  }

  /** Clear win line overlay */
  clearWinLine(): void {
    this.winLineOverlay.clear();
  }

  isSpinning(): boolean {
    return this.reels.some((reel) => !reel.isIdle());
  }

  /**
   * Force all reels to stop immediately.
   * Used when user clicks STOP button during spinning.
   * Applies pending result if available, then snaps all reels to final position.
   */
  forceStopAll(): void {
    // Clear any pending stop timer
    this.clearStopTimer();

    // Apply pending result to any reels that haven't received it yet
    if (this.pendingResult) {
      for (let i = 0; i < this.reels.length; i++) {
        if (!this.reels[i].isIdle()) {
          // Give the reel its target symbols if not already set
          this.reels[i].requestStop(this.pendingResult[i] ?? []);
        }
      }
    }

    // Force stop all reels immediately
    for (const reel of this.reels) {
      reel.forceStop();
    }

    // Clear pending and trigger callback
    this.pendingResult = null;
    this.stopQueue = [];

    if (this.onAllStopped) {
      this.onAllStopped();
      this.onAllStopped = null;
    }
  }

  /**
   * Update multiplier reel to exclude specific symbols (e.g., 1x when Extra Bet ON).
   * Replaces any excluded symbols with a random valid symbol from the allowed pool.
   * @param reelIndex - Which reel to update (typically the multiplier reel)
   * @param allowedPool - Valid symbols to display (excludes 1x when Extra Bet is ON)
   */
  updateReelSymbols(reelIndex: number, allowedPool: string[]): void {
    const reel = this.reels[reelIndex];
    if (!reel || allowedPool.length === 0) return;

    // Get current visible symbols and replace any not in allowedPool
    const currentSymbols: string[] = [];
    for (let r = 0; r < this.def.visibleRows; r++) {
      const symbol = reel.getVisibleSymbol(r);
      const symbolId = symbol?.getSymbolId() ?? "";

      if (allowedPool.includes(symbolId)) {
        currentSymbols.push(symbolId);
      } else {
        // Replace with random from allowed pool
        const replacement = allowedPool[Math.floor(Math.random() * allowedPool.length)];
        currentSymbols.push(replacement);
      }
    }

    // Apply updated symbols
    reel.setSymbols(currentSymbols);
  }

  /**
   * Update a reel's symbol pool used during spin animation.
   * @param reelIndex - Which reel to update
   * @param pool - New symbol pool for random symbol generation during spin
   */
  setReelSymbolPool(reelIndex: number, pool: string[]): void {
    this.reels[reelIndex]?.setSymbolPool(pool);
  }

  update(dt: number): void {
    for (const reel of this.reels) {
      reel.update(dt);
    }
    this.winLineOverlay.update(dt);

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
