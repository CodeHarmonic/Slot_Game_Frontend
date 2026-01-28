import { Container } from "pixi.js";
import { ReelView } from "./reels/ReelView";
import { SpinButton } from "./ui/SpinButton";
import type { AssetLoader } from "../assets/AssetLoader";

export class Scene extends Container {
  private reel: ReelView;
  private spinButton: SpinButton;

  constructor(onSpinClick: () => void, assetLoader: AssetLoader) {
    super();
    console.log("[VIEW] Scene - Creating scene with AssetLoader");

    // --- Reel ---
    console.log("[VIEW] Scene - Creating ReelView with AssetLoader");
    this.reel = new ReelView(assetLoader);
    this.reel.position.set(200, 150);
    this.addChild(this.reel);

    // --- Spin Button ---
    console.log("[VIEW] Scene - Creating SpinButton with AssetLoader");
    this.spinButton = new SpinButton(onSpinClick, assetLoader);
    this.spinButton.position.set(330, 500);
    this.addChild(this.spinButton);

    console.log("[VIEW] Scene - Scene creation complete");
  }

  // ---- Visual APIs (called by timelines / controller) ----

  startSpin() {
    console.log("[VIEW] Scene.startSpin() - Triggering reel animation start");
    this.reel.startSpin();
  }

  stopSpin(result?: any) {
    console.log("[VIEW] Scene.stopSpin() - Stopping reel animation");
    this.reel.stopSpin(result);
  }

  showWin() {
    this.reel.showWin();
  }

  update() {
    this.reel.update();
  }
}
