import { Container, Graphics } from "pixi.js";
import type { DerivedLayout } from "../../config/GameDefinition";

/**
 * WinLineOverlay
 * ----------------
 * Draws animated paylines across the reels to visualize wins.
 * Sits on top of the reel symbols as an overlay.
 */
export class WinLineOverlay extends Container {
  private lineGraphics: Graphics;
  private layout: DerivedLayout;
  private symbolWidth: number;
  private symbolHeight: number;

  // Animation state
  private animationTimer = 0;
  private isAnimating = false;

  // Line colors — each payline gets a distinct color
  private static LINE_COLORS = [
    0xffd700, // gold (line 0)
    0x00ff00, // green (line 1)
    0xff00ff, // magenta (line 2)
    0x00ffff, // cyan (line 3)
    0xff6600, // orange (line 4)
  ];

  constructor(
    layout: DerivedLayout,
    symbolWidth: number,
    symbolHeight: number
  ) {
    super();
    this.layout = layout;
    this.symbolWidth = symbolWidth;
    this.symbolHeight = symbolHeight;

    this.lineGraphics = new Graphics();
    this.addChild(this.lineGraphics);
  }

  /**
   * Draw a single payline connecting the winning positions.
   * @param payLine - Array of row indices for each reel (e.g., [1, 1, 1] for middle line)
   * @param lineId - Payline index (determines color)
   * @param reelCount - Number of reels to draw across (usually 3 for payline games)
   */
  showLine(payLine: number[], lineId: number, reelCount: number): void {
    this.lineGraphics.clear();
    this.isAnimating = true;
    this.animationTimer = 0;

    const color = WinLineOverlay.LINE_COLORS[lineId % WinLineOverlay.LINE_COLORS.length];
    const reelWidth = this.layout.reelWidth;
    const reelSpacing = (this.layout.totalWidth - reelWidth * reelCount) / Math.max(reelCount - 1, 1);

    // Calculate center points for each symbol on the payline
    const points: { x: number; y: number }[] = [];
    for (let reel = 0; reel < Math.min(payLine.length, reelCount); reel++) {
      const row = payLine[reel];
      const x = reel * (reelWidth + reelSpacing) + this.symbolWidth / 2;
      const y = row * this.symbolHeight + this.symbolHeight / 2;
      points.push({ x, y });
    }

    if (points.length < 2) return;

    // Draw glow effect (thicker, semi-transparent)
    this.lineGraphics.lineStyle(8, color, 0.3);
    this.lineGraphics.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      this.lineGraphics.lineTo(points[i].x, points[i].y);
    }

    // Draw main line
    this.lineGraphics.lineStyle(3, color, 1);
    this.lineGraphics.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      this.lineGraphics.lineTo(points[i].x, points[i].y);
    }

    // Draw circles at each connection point
    for (const pt of points) {
      this.lineGraphics.beginFill(color, 0.8);
      this.lineGraphics.drawCircle(pt.x, pt.y, 6);
      this.lineGraphics.endFill();
    }
  }

  /**
   * Clear all drawn lines.
   */
  clear(): void {
    this.lineGraphics.clear();
    this.isAnimating = false;
    this.animationTimer = 0;
  }

  /**
   * Update animation (pulsing glow effect).
   */
  update(dt: number): void {
    if (!this.isAnimating) return;

    this.animationTimer += dt * 0.1;
    const pulse = 0.7 + 0.3 * Math.sin(this.animationTimer * Math.PI * 2);
    this.lineGraphics.alpha = pulse;
  }
}
