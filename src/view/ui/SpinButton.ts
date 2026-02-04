import { Container, Graphics, Text, Sprite, Texture } from "pixi.js";
import type { AssetLoader } from "../../assets/AssetLoader";

export class SpinButton extends Container {
  private button: Sprite | Graphics;
  private assetLoader: AssetLoader;

  constructor(onClick: () => void, assetLoader: AssetLoader) {
    super();
    console.log("[VIEW] SpinButton - Creating SpinButton with AssetLoader");

    this.assetLoader = assetLoader;

    // Try to get button texture from AssetLoader
    const buttonTexture = assetLoader.getAsset<Texture>("btn-spin-normal");

    if (buttonTexture) {
      console.log("[VIEW] SpinButton - Using loaded texture for spin button");
      this.button = new Sprite(buttonTexture);
      // Scale down if needed (keep aspect ratio)
      this.button.scale.set(0.2);
      this.button.anchor.set(0.5);
      this.addChild(this.button);
    } else {
      // Fallback to placeholder graphics if asset not loaded
      console.log("[VIEW] SpinButton - Using fallback graphics for spin button (texture not found)");
      const bg = new Graphics()
        .beginFill(0xff3300)
        .drawRoundedRect(0, 0, 140, 50, 12)
        .endFill();

      const label = new Text("SPIN", {
        fill: 0x000000,
        fontSize: 18,
        fontWeight: "bold",
      });

      label.anchor.set(0.5);
      label.position.set(70, 25);

      this.addChild(bg, label);
      this.button = bg;
    }

    // Make interactive
    this.eventMode = "static";
    this.cursor = "pointer";

    this.on("pointertap", () => {
      console.log("[VIEW] SpinButton - User clicked spin button");
      onClick();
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
   * Disable the button (e.g., during spin)
   */
  disable() {
    console.log("[VIEW] SpinButton.disable() - Disabling spin button");
    this.eventMode = "none";
    this.cursor = "default";

    // Use stop button texture when disabled/spinning
    const disabledTexture = this.assetLoader.getAsset<Texture>("btn-spin-stop");
    if (disabledTexture && this.button instanceof Sprite) {
      this.button.texture = disabledTexture;
    } else {
      this.button.tint = 0x888888;
    }
  }

  /**
   * Enable the button
   */
  enable() {
    console.log("[VIEW] SpinButton.enable() - Enabling spin button");
    this.eventMode = "static";
    this.cursor = "pointer";

    const normalTexture = this.assetLoader.getAsset<Texture>("btn-spin-normal");
    if (normalTexture && this.button instanceof Sprite) {
      this.button.texture = normalTexture;
    }
    this.button.tint = 0xffffff;
  }
}
