import { Container, Graphics, Text, Sprite, Texture } from "pixi.js";
import type { AssetLoader } from "../../assets/AssetLoader";

export class ReelView extends Container {
  private symbols: Container[] = [];
  private isSpinning = false;
  private speed = 15;
  private assetLoader: AssetLoader;

  private readonly SYMBOL_HEIGHT = 80;
  private readonly SYMBOL_COUNT = 5;

  constructor(assetLoader: AssetLoader) {
    super();
    console.log("[VIEW] ReelView - Creating ReelView with AssetLoader");
    this.assetLoader = assetLoader;
    this.createSymbols();
  }

  // --------------------
  // Setup
  // --------------------
  private createSymbols() {
    console.log("[VIEW] ReelView - Creating symbol containers");
    for (let i = 0; i < this.SYMBOL_COUNT; i++) {
      const symbol = this.createSymbol(i);
      symbol.y = i * this.SYMBOL_HEIGHT;
      this.symbols.push(symbol);
      this.addChild(symbol);
    }
    console.log(`[VIEW] ReelView - Created ${this.SYMBOL_COUNT} symbols`);
  }

  private createSymbol(index: number): Container {
    const c = new Container();

    // Try to get texture from AssetLoader
    const symbolId = index % 10;
    const texture = this.assetLoader.getAsset<Texture>(`symbol-${symbolId}`);

    if (texture) {
      console.log(`[VIEW] ReelView - Using loaded texture for symbol-${symbolId}`);
      const sprite = new Sprite(texture);
      sprite.width = 120;
      sprite.height = this.SYMBOL_HEIGHT;
      c.addChild(sprite);
    } else {
      // Fallback to placeholder graphics if asset not loaded
      console.log(`[VIEW] ReelView - Using fallback graphics for symbol-${symbolId} (texture not found)`);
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
    }

    return c;
  }

  // --------------------
  // Animation API
  // --------------------
  startSpin() {
    console.log("[ANIMATION] ReelView.startSpin() - Starting reel spinning animation");
    this.isSpinning = true;
  }

  stopSpin(result?: any) {
    console.log("[ANIMATION] ReelView.stopSpin() - Stopping reel spinning animation");
    this.isSpinning = false;

    // If result contains symbol data, update symbols
    if (result?.reelStops) {
      console.log("[ANIMATION] ReelView.stopSpin() - Displaying result symbols:", result.reelStops);
      this.displayResult(result.reelStops);
    } else {
      console.log("[ANIMATION] ReelView.stopSpin() - No result data, aligning symbols");
      this.alignSymbols();
    }
  }

  /**
   * Display specific symbols from backend result
   */
  private displayResult(reelStops: number[]) {
    console.log("[ANIMATION] ReelView.displayResult() - Updating symbols with backend result");

    for (let i = 0; i < Math.min(this.symbols.length, reelStops.length); i++) {
      const symbolId = reelStops[i];
      const texture = this.assetLoader.getAsset<Texture>(`symbol-${symbolId}`);

      if (texture) {
        // Find sprite in container and update texture
        const container = this.symbols[i];
        const sprite = container.children[0] as Sprite;
        if (sprite && sprite instanceof Sprite) {
          sprite.texture = texture;
          console.log(`[ANIMATION] ReelView.displayResult() - Updated symbol ${i} to symbol-${symbolId}`);
        }
      }
    }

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
    console.log("[ANIMATION] ReelView.showWin() - WIN animation placeholder");
  }
}
