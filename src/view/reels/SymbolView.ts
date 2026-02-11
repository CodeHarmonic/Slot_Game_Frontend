import { Container, Graphics, Text, Sprite, Texture } from "pixi.js";
import type { AssetLoader } from "../../assets/AssetLoader";

/**
 * SymbolView
 * ----------------
 * Displays a single slot symbol.
 * Can display a loaded texture or a colored placeholder.
 */
export class SymbolView extends Container {
  private symbolId: string = "";
  private sprite: Sprite | null = null;
  private assetLoader: AssetLoader;
  private symbolWidth: number;
  private symbolHeight: number;
  private highlightBorder: Graphics | null = null;

  constructor(assetLoader: AssetLoader, symbolWidth: number, symbolHeight: number) {
    super();
    this.assetLoader = assetLoader;
    this.symbolWidth = symbolWidth;
    this.symbolHeight = symbolHeight;
  }

  setSymbol(symbolId: string): void {
    if (this.symbolId === symbolId) return;
    this.symbolId = symbolId;

    // Clear current display
    this.removeChildren();
    this.sprite = null;

    // Try texture first - asset key matches symbol ID
    const texture = this.assetLoader.getAsset<Texture>(symbolId);

    if (texture) {
      this.sprite = new Sprite(texture);
      this.sprite.width = this.symbolWidth;
      this.sprite.height = this.symbolHeight;
      this.addChild(this.sprite);
    } else {
      this.showPlaceholder(symbolId);
    }
  }

  getSymbolId(): string {
    return this.symbolId;
  }

  highlight(): void {
    this.alpha = 1;
    if (!this.highlightBorder) {
      this.highlightBorder = new Graphics()
        .lineStyle(3, 0xffd700)
        .drawRoundedRect(1, 1, this.symbolWidth - 2, this.symbolHeight - 2, 6);
      this.addChild(this.highlightBorder);
    }
  }

  dim(): void {
    this.alpha = 0.3;
  }

  resetEffects(): void {
    this.alpha = 1;
    if (this.highlightBorder) {
      this.removeChild(this.highlightBorder);
      this.highlightBorder.destroy();
      this.highlightBorder = null;
    }
  }

  private showPlaceholder(symbolId: string): void {
    const c = new Container();

    // Deterministic color from symbol ID string
    const colors = [
      0xE74C3C, 0x3498DB, 0x2ECC71, 0xF39C12, 0x9B59B6,
      0x1ABC9C, 0xE67E22, 0x2980B9, 0x27AE60, 0xC0392B,
    ];
    let hash = 0;
    for (const ch of symbolId) hash += ch.charCodeAt(0);
    const color = colors[hash % colors.length];

    const bg = new Graphics()
      .beginFill(color)
      .drawRoundedRect(2, 2, this.symbolWidth - 4, this.symbolHeight - 4, 8)
      .endFill();

    const label = new Text(symbolId, {
      fill: 0xffffff,
      fontSize: 28,
      fontWeight: "bold",
    });
    label.anchor.set(0.5);
    label.position.set(this.symbolWidth / 2, this.symbolHeight / 2);

    c.addChild(bg, label);
    this.addChild(c);
  }
}
