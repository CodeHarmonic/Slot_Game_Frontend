import { Container } from "pixi.js";
import { ReelContainer } from "./reels/ReelContainer";
import { SpinButton } from "./ui/SpinButton";
import type { AssetLoader } from "../assets/AssetLoader";
import type { GameDefinition, DerivedLayout } from "../config/GameDefinition";

export class Scene extends Container {
  private reelContainer: ReelContainer;
  private spinButton: SpinButton;
  private def: GameDefinition;

  constructor(def: GameDefinition, layout: DerivedLayout, onSpinClick: () => void, assetLoader: AssetLoader) {
    super();
    this.def = def;

    // --- Reels ---
    this.reelContainer = new ReelContainer(def, layout, assetLoader);
    this.reelContainer.position.set(100, 80);
    this.addChild(this.reelContainer);

    // --- Spin Button ---
    this.spinButton = new SpinButton(onSpinClick, assetLoader);
    // Center button below reels
    this.spinButton.position.set(
      100 + layout.totalWidth / 2,
      80 + layout.visibleHeight + 40
    );
    this.addChild(this.spinButton);
  }

  startSpin(): void {
    this.reelContainer.startSpin();
  }

  stopSpin(result?: any): void {
    // Use server result or generate random fallback
    const reelStops: string[][] = result?.reelStops ?? this.generateRandomResult();
    this.reelContainer.stopSpin(reelStops, () => {
      console.log("[VIEW] Scene - All reels stopped");
    });
  }

  private generateRandomResult(): string[][] {
    return this.def.reels.map(reel => {
      const col: string[] = [];
      for (let row = 0; row < this.def.visibleRows; row++) {
        col.push(reel.symbolPool[Math.floor(Math.random() * reel.symbolPool.length)]);
      }
      return col;
    });
  }

  showWin(): void {
    // Will be implemented with win presentation system
  }

  update(dt: number = 1): void {
    this.reelContainer.update(dt);
  }
}
