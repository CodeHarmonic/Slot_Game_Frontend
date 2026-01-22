import { Container, Graphics, Text } from "pixi.js";

export class ReelView extends Container {
  private symbols: Container[] = [];
  private isSpinning = false;
  private speed = 15;

  private readonly SYMBOL_HEIGHT = 80;
  private readonly SYMBOL_COUNT = 5;

  constructor() {
    super();
    this.createSymbols();
  }

  // --------------------
  // Setup
  // --------------------
  private createSymbols() {
    for (let i = 0; i < this.SYMBOL_COUNT; i++) {
      const symbol = this.createSymbol(i);
      symbol.y = i * this.SYMBOL_HEIGHT;
      this.symbols.push(symbol);
      this.addChild(symbol);
    }
  }

  private createSymbol(index: number): Container {
    const c = new Container();

    const bg = new Graphics()
      .beginFill(0xffffff * Math.random())
      .drawRect(0, 0, 120, this.SYMBOL_HEIGHT)
      .endFill();

    const label = new Text(`SYM ${index}`, {
      fill: 0x000000,
      fontSize: 16
    });

    label.anchor.set(0.5);
    label.position.set(60, this.SYMBOL_HEIGHT / 2);

    c.addChild(bg, label);
    return c;
  }

  // --------------------
  // Animation API
  // --------------------
  startSpin() {
    console.log("[ANIMATION] ReelView.startSpin() - Starting reel spinning animation");
    this.isSpinning = true;
  }

  stopSpin(_result?: any) {
    console.log("[ANIMATION] ReelView.stopSpin() - Stopping reel spinning animation and aligning symbols");
    this.isSpinning = false;
    this.alignSymbols();
  }

  // --------------------
  // Update (called externally)
  // --------------------
  update() {
    if (!this.isSpinning) return;

    for (const symbol of this.symbols) {
      symbol.y += this.speed;

      if (symbol.y >= this.SYMBOL_HEIGHT * this.SYMBOL_COUNT) {
        symbol.y -= this.SYMBOL_HEIGHT * this.SYMBOL_COUNT;
      }
    }
  }

  // --------------------
  // Helpers
  // --------------------
  private alignSymbols() {
    this.symbols.forEach((s, i) => {
      s.y = i * this.SYMBOL_HEIGHT;
    });
  }

  showWin() {
    // placeholder for later
    console.log("WIN animation placeholder");
  }
}
