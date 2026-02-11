import { Container, Graphics, Text } from "pixi.js";

/**
 * MultiplierOverlay
 * ----------------
 * Displays the active multiplier (e.g., "x5") during win presentation.
 * Appears as a large, animated badge over the multiplier reel.
 */
export class MultiplierOverlay extends Container {
  private background: Graphics;
  private label: Text;
  private animationTimer = 0;
  private isAnimating = false;
  private targetScale = 1;

  constructor() {
    super();

    // Golden badge background
    this.background = new Graphics();
    this.addChild(this.background);

    // Multiplier text
    this.label = new Text("", {
      fontSize: 48,
      fontWeight: "bold",
      fill: 0xffffff,
      stroke: 0x000000,
      strokeThickness: 4,
      dropShadow: true,
      dropShadowColor: 0x000000,
      dropShadowBlur: 4,
      dropShadowDistance: 2,
    });
    this.label.anchor.set(0.5);
    this.addChild(this.label);

    this.visible = false;
  }

  /**
   * Show the multiplier badge with pop-in animation.
   * @param multiplier - The multiplier value (e.g., 5 for "x5")
   */
  show(multiplier: number): void {
    if (multiplier <= 1) {
      this.hide();
      return;
    }

    this.label.text = `x${multiplier}`;
    this.drawBackground();

    this.visible = true;
    this.isAnimating = true;
    this.animationTimer = 0;
    this.scale.set(0.5);
    this.alpha = 0;
    this.targetScale = 1;
  }

  /**
   * Hide the multiplier badge.
   */
  hide(): void {
    this.visible = false;
    this.isAnimating = false;
  }

  /**
   * Update animation (pop-in + pulse).
   */
  update(dt: number): void {
    if (!this.isAnimating) return;

    this.animationTimer += dt * 0.1;

    // Pop-in animation (first 0.3s)
    if (this.animationTimer < 0.3) {
      const t = this.animationTimer / 0.3;
      const easeOut = 1 - Math.pow(1 - t, 3);
      this.scale.set(0.5 + 0.6 * easeOut);
      this.alpha = easeOut;
    } else {
      // Pulse animation after pop-in
      const pulse = 1 + 0.05 * Math.sin((this.animationTimer - 0.3) * Math.PI * 4);
      this.scale.set(this.targetScale * pulse);
      this.alpha = 1;
    }
  }

  private drawBackground(): void {
    this.background.clear();

    const padding = 20;
    const width = this.label.width + padding * 2;
    const height = this.label.height + padding;

    // Gradient-like effect with multiple layers
    // Outer glow
    this.background.beginFill(0xffd700, 0.3);
    this.background.drawRoundedRect(-width / 2 - 8, -height / 2 - 8, width + 16, height + 16, 16);
    this.background.endFill();

    // Main background
    this.background.beginFill(0xc9a44a);
    this.background.lineStyle(3, 0xffd700);
    this.background.drawRoundedRect(-width / 2, -height / 2, width, height, 12);
    this.background.endFill();

    // Inner highlight
    this.background.beginFill(0xffe066, 0.4);
    this.background.drawRoundedRect(-width / 2 + 4, -height / 2 + 4, width - 8, height / 2 - 4, 8);
    this.background.endFill();
  }
}
