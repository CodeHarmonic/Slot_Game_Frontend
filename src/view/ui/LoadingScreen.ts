import { Container, Graphics, Text } from "pixi.js";

/**
 * LoadingScreen
 * ----------------
 * Simple loading screen with progress bar
 * Displays while assets are being loaded
 */

export class LoadingScreen extends Container {
  private background!: Graphics;
  private progressBar!: Graphics;
  private progressBarBg!: Graphics;
  private loadingText!: Text;
  private percentText!: Text;

  private readonly BAR_WIDTH = 400;
  private readonly BAR_HEIGHT = 30;

  constructor() {
    super();
    this.createBackground();
    this.createProgressBar();
    this.createText();
  }

  private createBackground() {
    this.background = new Graphics()
      .beginFill(0x000000, 0.8)
      .drawRect(0, 0, 800, 600)
      .endFill();
    this.addChild(this.background);
  }

  private createProgressBar() {
    // Progress bar background
    this.progressBarBg = new Graphics()
      .beginFill(0x333333)
      .drawRoundedRect(0, 0, this.BAR_WIDTH, this.BAR_HEIGHT, 5)
      .endFill();
    this.progressBarBg.position.set(200, 285);
    this.addChild(this.progressBarBg);

    // Progress bar fill
    this.progressBar = new Graphics();
    this.progressBar.position.set(200, 285);
    this.addChild(this.progressBar);
  }

  private createText() {
    this.loadingText = new Text("Loading Assets...", {
      fill: 0xffffff,
      fontSize: 24,
      fontFamily: "Arial",
    });
    this.loadingText.anchor.set(0.5);
    this.loadingText.position.set(400, 250);
    this.addChild(this.loadingText);

    this.percentText = new Text("0%", {
      fill: 0xffffff,
      fontSize: 18,
      fontFamily: "Arial",
    });
    this.percentText.anchor.set(0.5);
    this.percentText.position.set(400, 330);
    this.addChild(this.percentText);
  }

  /**
   * Update the progress bar
   * @param progress - Progress value from 0 to 1
   */
  updateProgress(progress: number) {
    const percent = Math.round(progress * 100);
    this.percentText.text = `${percent}%`;

    // Redraw progress bar
    this.progressBar.clear();
    this.progressBar
      .beginFill(0x00ff00)
      .drawRoundedRect(0, 0, this.BAR_WIDTH * progress, this.BAR_HEIGHT, 5)
      .endFill();

    console.log(`[VIEW] LoadingScreen - Progress: ${percent}%`);
  }

  /**
   * Update the loading text
   * @param text - Text to display
   */
  updateText(text: string) {
    this.loadingText.text = text;
  }
}
