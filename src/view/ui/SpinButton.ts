import { Container, Graphics, Text, Sprite, Texture } from "pixi.js";
import type { AssetLoader } from "../../assets/AssetLoader";

/**
 * SpinButton
 * ----------------
 * Dual-mode button: SPIN mode (idle) and STOP mode (during spinning).
 * In STOP mode, clicking will trigger onStopClick to force-stop reels.
 */
export class SpinButton extends Container {
  private button: Sprite | Graphics;
  private fallbackLabel: Text | null = null;
  private assetLoader: AssetLoader;
  private onSpinClick: () => void;

  // Stop mode
  private isStopMode = false;
  public onStopClick: (() => void) | null = null;

  constructor(onClick: () => void, assetLoader: AssetLoader) {
    super();
    console.log("[VIEW] SpinButton - Creating SpinButton with AssetLoader");

    this.assetLoader = assetLoader;
    this.onSpinClick = onClick;

    // Try to get button texture from AssetLoader
    const buttonTexture = assetLoader.getAsset<Texture>("btn-spin-normal");

    if (buttonTexture) {
      console.log("[VIEW] SpinButton - Using loaded texture for spin button");
      this.button = new Sprite(buttonTexture);
      // Scale to fit HUD control bar (~48px tall)
      this.button.scale.set(0.11);
      this.button.anchor.set(0.5);
      this.addChild(this.button);
    } else {
      // Fallback to placeholder graphics if asset not loaded (centered on origin)
      console.log("[VIEW] SpinButton - Using fallback graphics for spin button (texture not found)");
      const bg = new Graphics()
        .beginFill(0x4CAF50)
        .drawRoundedRect(-70, -25, 140, 50, 12)
        .endFill();

      this.fallbackLabel = new Text("SPIN", {
        fill: 0xffffff,
        fontSize: 18,
        fontWeight: "bold",
      });

      this.fallbackLabel.anchor.set(0.5);
      this.fallbackLabel.position.set(0, 0);

      this.addChild(bg, this.fallbackLabel);
      this.button = bg;
    }

    // Make interactive
    this.eventMode = "static";
    this.cursor = "pointer";

    this.on("pointertap", () => {
      if (this.isStopMode) {
        console.log("[VIEW] SpinButton - User clicked STOP button");
        this.onStopClick?.();
      } else {
        console.log("[VIEW] SpinButton - User clicked SPIN button");
        this.onSpinClick();
      }
    });

    // Hover effects
    this.on("pointerover", () => {
      this.onHover();
    });

    this.on("pointerout", () => {
      this.onOut();
    });

    console.log("[VIEW] SpinButton - SpinButton creation complete");
  }

  private onHover() {
    // Try to use pressed texture for hover effect
    const hoverTexture = this.assetLoader.getAsset<Texture>("btn-spin-pressed");
    if (hoverTexture && this.button instanceof Sprite) {
      this.button.texture = hoverTexture;
    } else {
      // Fallback tint
      this.button.tint = 0xdddddd;
    }
  }

  private onOut() {
    // Try to use normal texture
    const normalTexture = this.assetLoader.getAsset<Texture>("btn-spin-normal");
    if (normalTexture && this.button instanceof Sprite) {
      this.button.texture = normalTexture;
    } else {
      // Reset fallback tint
      this.button.tint = 0xffffff;
    }
  }

  /**
   * Enter stop mode - button becomes clickable STOP button during spinning.
   * Called when state changes to SPINNING.
   */
  setStopMode(enabled: boolean): void {
    this.isStopMode = enabled;

    if (enabled) {
      console.log("[VIEW] SpinButton.setStopMode(true) - Entering STOP mode");
      this.eventMode = "static";
      this.cursor = "pointer";

      // Use stop button texture
      const stopTexture = this.assetLoader.getAsset<Texture>("btn-spin-stop");
      if (stopTexture && this.button instanceof Sprite) {
        this.button.texture = stopTexture;
      } else if (this.fallbackLabel) {
        // Fallback: change label and color
        this.fallbackLabel.text = "STOP";
        (this.button as Graphics).clear();
        (this.button as Graphics)
          .beginFill(0xf44336)
          .drawRoundedRect(-70, -25, 140, 50, 12)
          .endFill();
      }
      this.button.tint = 0xffffff;
    } else {
      console.log("[VIEW] SpinButton.setStopMode(false) - Exiting STOP mode");
      // Restore to normal spin button (will be handled by enable())
      this.enable();
    }
  }

  /**
   * Disable the button completely (e.g., insufficient balance)
   */
  disable() {
    console.log("[VIEW] SpinButton.disable() - Disabling spin button");
    this.isStopMode = false;
    this.eventMode = "none";
    this.cursor = "default";

    const normalTexture = this.assetLoader.getAsset<Texture>("btn-spin-normal");
    if (normalTexture && this.button instanceof Sprite) {
      this.button.texture = normalTexture;
    } else if (this.fallbackLabel) {
      this.fallbackLabel.text = "SPIN";
    }
    this.button.tint = 0x888888;
  }

  /**
   * Enable the button (normal SPIN mode)
   */
  enable() {
    console.log("[VIEW] SpinButton.enable() - Enabling spin button");
    this.isStopMode = false;
    this.eventMode = "static";
    this.cursor = "pointer";

    const normalTexture = this.assetLoader.getAsset<Texture>("btn-spin-normal");
    if (normalTexture && this.button instanceof Sprite) {
      this.button.texture = normalTexture;
    } else if (this.fallbackLabel) {
      this.fallbackLabel.text = "SPIN";
      (this.button as Graphics).clear();
      (this.button as Graphics)
        .beginFill(0x4CAF50)
        .drawRoundedRect(-70, -25, 140, 50, 12)
        .endFill();
    }
    this.button.tint = 0xffffff;
  }
}
