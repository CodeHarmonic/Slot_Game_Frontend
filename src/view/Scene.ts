import { Container } from "pixi.js";
import { ReelContainer } from "./reels/ReelContainer";
import { MultiplierOverlay } from "./ui/MultiplierOverlay";
import type { AssetLoader } from "../assets/AssetLoader";
import type { GameDefinition, DerivedLayout } from "../config/GameDefinition";
import type { WinLine } from "../model/SpinResultModel";

export class Scene extends Container {
  private reelContainer: ReelContainer;
  private multiplierOverlay: MultiplierOverlay;
  private def: GameDefinition;
  private layout: DerivedLayout;
  private winTimer: ReturnType<typeof setTimeout> | null = null;
  private winLineIndex = 0;

  /** Set by main.ts — fires after all reels finish stopping */
  public onReelsStopped: (() => void) | null = null;

  constructor(def: GameDefinition, layout: DerivedLayout, assetLoader: AssetLoader) {
    super();
    this.def = def;
    this.layout = layout;

    // --- Reels ---
    this.reelContainer = new ReelContainer(def, layout, assetLoader);
    this.reelContainer.position.set(100, 80);
    this.addChild(this.reelContainer);

    // --- Multiplier Overlay (positioned over multiplier reel) ---
    this.multiplierOverlay = new MultiplierOverlay();
    this.addChild(this.multiplierOverlay);
    this.positionMultiplierOverlay();
  }

  private positionMultiplierOverlay(): void {
    if (!this.def.multiplier) return;

    const reelIndex = this.def.multiplier.reelIndex;
    const reelX = 100 + reelIndex * (this.layout.reelWidth + this.def.reelSpacing);
    const reelCenterX = reelX + this.def.symbolWidth / 2;
    const reelCenterY = 80 + this.layout.visibleHeight / 2;

    this.multiplierOverlay.position.set(reelCenterX, reelCenterY);
  }

  startSpin(): void {
    this.clearWin();
    this.reelContainer.startSpin();
  }

  stopSpin(result?: any): void {
    const reelStops: string[][] = result?.reelStops ?? this.generateRandomResult();
    this.reelContainer.stopSpin(reelStops, () => {
      console.log("[VIEW] Scene - All reels stopped");
      this.onReelsStopped?.();
    });
  }

  /**
   * Force all reels to stop immediately.
   * Used when user clicks STOP button during spinning.
   */
  forceStopSpin(): void {
    console.log("[VIEW] Scene - Force stopping all reels");
    this.reelContainer.forceStopAll();
  }

  /**
   * Check if reels are currently spinning.
   */
  isSpinning(): boolean {
    return this.reelContainer.isSpinning();
  }

  private generateRandomResult(): string[][] {
    return this.def.reels.map(reel => {
      const col: string[] = [];
      for (let row = 0; row < this.def.visibleRows; row++) {
        col.push(reel.symbolPool[Math.floor(Math.random() * reel.symbolPool.length)]);
      }
      return col;
    });
  }

  /**
   * Win presentation — cycles through winning lines.
   * Dims all symbols, then highlights each win line for 1.5s.
   * Shows multiplier overlay if multiplier > 1.
   * Calls onComplete when all lines have been shown.
   */
  showWin(winLines: WinLine[], def: GameDefinition, onComplete: () => void, multiplier: number = 1): void {
    if (winLines.length === 0) {
      onComplete();
      return;
    }

    // Show multiplier if > 1
    if (multiplier > 1) {
      this.multiplierOverlay.show(multiplier);
    }

    this.winLineIndex = 0;
    const LINE_DISPLAY_MS = 1500;

    const showNextLine = () => {
      if (this.winLineIndex >= winLines.length) {
        // All lines shown — brief pause then complete
        this.reelContainer.resetEffects();
        this.winTimer = setTimeout(onComplete, 500);
        return;
      }

      const wl = winLines[this.winLineIndex];
      const payLine = def.payLines?.[wl.lineId];
      if (!payLine) {
        this.winLineIndex++;
        showNextLine();
        return;
      }

      // Dim all, then highlight winning positions + draw line
      this.reelContainer.dimAll();
      const positions = payLine.map((row, reel) => ({ reel, row }));
      this.reelContainer.highlightPositions(positions);
      this.reelContainer.showWinLine(payLine, wl.lineId);

      this.winLineIndex++;
      this.winTimer = setTimeout(showNextLine, LINE_DISPLAY_MS);
    };

    showNextLine();
  }

  clearWin(): void {
    if (this.winTimer) {
      clearTimeout(this.winTimer);
      this.winTimer = null;
    }
    this.reelContainer.resetEffects();
    this.multiplierOverlay.hide();
  }

  /**
   * Update a specific reel's symbols to only show allowed symbols.
   * Used when Extra Bet is toggled to remove 1x from multiplier reel display.
   */
  updateReelSymbols(reelIndex: number, allowedPool: string[]): void {
    this.reelContainer.updateReelSymbols(reelIndex, allowedPool);
  }

  /**
   * Update a reel's symbol pool for spin animation.
   * Used when Extra Bet is toggled to exclude 1x during spinning.
   */
  setReelSymbolPool(reelIndex: number, pool: string[]): void {
    this.reelContainer.setReelSymbolPool(reelIndex, pool);
  }

  /**
   * Get visible symbol IDs for a specific reel.
   */
  getReelSymbols(reelIndex: number): string[] {
    return this.reelContainer.getReelSymbols(reelIndex);
  }

  /**
   * Set visible symbols for a specific reel directly.
   */
  setReelSymbols(reelIndex: number, symbols: string[]): void {
    this.reelContainer.setReelSymbols(reelIndex, symbols);
  }

  update(dt: number = 1): void {
    this.reelContainer.update(dt);
    this.multiplierOverlay.update(dt);
  }
}
