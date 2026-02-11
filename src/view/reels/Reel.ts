import { Container, Graphics } from "pixi.js";
import { SymbolView } from "./SymbolView";
import { ReelConfig } from "./ReelConfig";
import type { AssetLoader } from "../../assets/AssetLoader";
import type { ReelLayout } from "../../config/GameDefinition";

export enum ReelState {
  IDLE = "IDLE",
  ACCELERATING = "ACCELERATING",
  SPINNING = "SPINNING",
  STOPPING = "STOPPING",
  BOUNCING = "BOUNCING",
}

/**
 * Reel
 * ----------------
 * A single reel column.
 * Manages a vertical strip of symbols that scroll during spin.
 *
 * Symbol layout (BUFFER=2, VISIBLE=3):
 *   [buffer 0]  ← hidden above
 *   [buffer 1]  ← hidden above
 *   [visible 0] ← top visible row
 *   [visible 1] ← middle visible row
 *   [visible 2] ← bottom visible row
 *   [buffer 3]  ← hidden below
 *   [buffer 4]  ← hidden below
 */
export class Reel extends Container {
  private strip: Container;
  private symbols: SymbolView[] = [];
  private assetLoader: AssetLoader;
  private symbolPool: string[];
  private layout: ReelLayout;
  private totalSymbols: number;

  private state: ReelState = ReelState.IDLE;
  private speed = 0;
  private targetSymbols: string[] | null = null;

  // Bounce tracking
  private bounceDirection = 1;
  private bounceElapsed = 0;

  constructor(assetLoader: AssetLoader, symbolPool: string[], layout: ReelLayout) {
    super();
    this.assetLoader = assetLoader;
    this.symbolPool = symbolPool;
    this.layout = layout;
    this.totalSymbols = layout.visibleRows + ReelConfig.BUFFER_SYMBOLS * 2;

    // Symbol strip - moves vertically
    this.strip = new Container();
    this.addChild(this.strip);

    // Mask to clip visible area
    const mask = new Graphics()
      .beginFill(0xffffff)
      .drawRect(0, 0, this.layout.symbolWidth, this.layout.visibleHeight)
      .endFill();
    this.addChild(mask);
    this.strip.mask = mask;

    this.createSymbols();
  }

  private createSymbols(): void {
    for (let i = 0; i < this.totalSymbols; i++) {
      const symbol = new SymbolView(this.assetLoader, this.layout.symbolWidth, this.layout.symbolHeight);
      const randomId = this.symbolPool[Math.floor(Math.random() * this.symbolPool.length)];
      symbol.setSymbol(randomId);

      // Position: buffer symbols start above visible area
      symbol.y = (i - ReelConfig.BUFFER_SYMBOLS) * this.layout.symbolHeight;

      this.symbols.push(symbol);
      this.strip.addChild(symbol);
    }
  }

  // ---- Public API ----

  startSpin(): void {
    if (this.state !== ReelState.IDLE) return;
    this.state = ReelState.ACCELERATING;
    this.speed = 0;
    this.targetSymbols = null;
  }

  /**
   * Request stop with specific result symbols.
   * @param symbols - Array of symbol IDs for visible rows (top to bottom)
   */
  requestStop(symbols: string[]): void {
    this.targetSymbols = symbols;
    this.state = ReelState.STOPPING;
  }

  /**
   * Force immediate stop - skip animation and snap to target.
   * Used when user clicks STOP button during spinning.
   */
  forceStop(): void {
    if (this.state === ReelState.IDLE) return;

    // If we have target symbols, apply them
    if (this.targetSymbols) {
      for (let i = 0; i < this.layout.visibleRows; i++) {
        const symbolIndex = i + ReelConfig.BUFFER_SYMBOLS;
        if (symbolIndex < this.symbols.length && i < this.targetSymbols.length) {
          this.symbols[symbolIndex].setSymbol(this.targetSymbols[i]);
        }
      }
      this.randomizeBuffers();
    }

    // Snap to grid and go to IDLE immediately (skip bounce)
    this.snapToGrid();
    this.speed = 0;
    this.state = ReelState.IDLE;
  }

  getState(): ReelState {
    return this.state;
  }

  isIdle(): boolean {
    return this.state === ReelState.IDLE;
  }

  getVisibleSymbol(row: number): SymbolView | null {
    const idx = row + ReelConfig.BUFFER_SYMBOLS;
    return idx < this.symbols.length ? this.symbols[idx] : null;
  }

  /**
   * Set visible symbols directly (no animation).
   * Used for initial display.
   */
  setSymbols(symbolIds: string[]): void {
    for (let i = 0; i < this.layout.visibleRows; i++) {
      const symbolIndex = i + ReelConfig.BUFFER_SYMBOLS;
      if (symbolIndex < this.symbols.length && i < symbolIds.length) {
        this.symbols[symbolIndex].setSymbol(symbolIds[i]);
      }
    }
  }

  /**
   * Update the symbol pool used during spin animation.
   * Used when Extra Bet is toggled to exclude 1x from multiplier reel.
   */
  setSymbolPool(pool: string[]): void {
    this.symbolPool = pool;
  }

  // ---- Frame Update ----

  update(dt: number): void {
    switch (this.state) {
      case ReelState.ACCELERATING:
        this.updateAccelerating(dt);
        break;
      case ReelState.SPINNING:
        this.updateSpinning(dt);
        break;
      case ReelState.STOPPING:
        this.updateStopping(dt);
        break;
      case ReelState.BOUNCING:
        this.updateBouncing(dt);
        break;
    }
  }

  private updateAccelerating(dt: number): void {
    this.speed += ReelConfig.SPIN_ACCELERATION * dt;
    if (this.speed >= ReelConfig.SPIN_SPEED) {
      this.speed = ReelConfig.SPIN_SPEED;
      this.state = ReelState.SPINNING;
    }
    this.moveSymbols(dt);
  }

  private updateSpinning(dt: number): void {
    this.moveSymbols(dt);
  }

  private updateStopping(_dt: number): void {
    // Place target symbols in visible positions and snap
    if (this.targetSymbols) {
      for (let i = 0; i < this.layout.visibleRows; i++) {
        const symbolIndex = i + ReelConfig.BUFFER_SYMBOLS;
        if (symbolIndex < this.symbols.length && i < this.targetSymbols.length) {
          this.symbols[symbolIndex].setSymbol(this.targetSymbols[i]);
        }
      }

      // Randomize buffer symbols
      this.randomizeBuffers();
    }

    // Snap to grid
    this.snapToGrid();

    // Start bounce
    this.speed = 0;
    this.bounceElapsed = 0;
    this.bounceDirection = 1;
    this.state = ReelState.BOUNCING;
  }

  private updateBouncing(dt: number): void {
    this.bounceElapsed += dt * 16.67; // approximate ms from dt

    if (this.bounceElapsed >= ReelConfig.BOUNCE_DURATION) {
      // Bounce complete - snap to final position
      this.strip.y = 0;
      this.state = ReelState.IDLE;
      return;
    }

    // Simple ease-out bounce
    const progress = this.bounceElapsed / ReelConfig.BOUNCE_DURATION;
    const ease = Math.sin(progress * Math.PI);
    this.strip.y = ease * ReelConfig.BOUNCE_DISTANCE * this.bounceDirection;
  }

  // ---- Movement Helpers ----

  private moveSymbols(dt: number): void {
    const moveAmount = this.speed * dt;

    for (const symbol of this.symbols) {
      symbol.y += moveAmount;
    }

    // Recycle symbols that go below visible area
    this.recycleSymbols();
  }

  private recycleSymbols(): void {
    const bottomEdge = this.layout.visibleHeight + (ReelConfig.BUFFER_SYMBOLS * this.layout.symbolHeight);

    for (const symbol of this.symbols) {
      if (symbol.y >= bottomEdge) {
        // Move to top
        const topY = this.getTopSymbolY() - this.layout.symbolHeight;
        symbol.y = topY;

        // Assign random symbol during spin
        if (this.state === ReelState.SPINNING || this.state === ReelState.ACCELERATING) {
          const randomId = this.symbolPool[Math.floor(Math.random() * this.symbolPool.length)];
          symbol.setSymbol(randomId);
        }
      }
    }
  }

  private getTopSymbolY(): number {
    let minY = Infinity;
    for (const symbol of this.symbols) {
      if (symbol.y < minY) minY = symbol.y;
    }
    return minY;
  }

  private snapToGrid(): void {
    // Position each symbol at its grid slot based on array index
    // symbols[0..1] = top buffers (y < 0)
    // symbols[2..4] = visible rows (y = 0, symbolHeight, 2*symbolHeight)
    // symbols[5..6] = bottom buffers (y > visibleHeight)
    for (let i = 0; i < this.symbols.length; i++) {
      this.symbols[i].y = (i - ReelConfig.BUFFER_SYMBOLS) * this.layout.symbolHeight;
    }

    this.strip.y = 0;
  }

  private randomizeBuffers(): void {
    // Top buffers
    for (let i = 0; i < ReelConfig.BUFFER_SYMBOLS; i++) {
      const randomId = this.symbolPool[Math.floor(Math.random() * this.symbolPool.length)];
      this.symbols[i].setSymbol(randomId);
    }

    // Bottom buffers
    for (let i = ReelConfig.BUFFER_SYMBOLS + this.layout.visibleRows; i < this.symbols.length; i++) {
      const randomId = this.symbolPool[Math.floor(Math.random() * this.symbolPool.length)];
      this.symbols[i].setSymbol(randomId);
    }
  }
}
