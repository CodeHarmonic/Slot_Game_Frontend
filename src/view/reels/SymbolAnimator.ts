import { Container } from "pixi.js";
import { Spine } from "pixi-spine";
import type { ISkeletonData } from "pixi-spine";
import type { AssetLoader } from "../../assets/AssetLoader";

/**
 * SymbolAnimator
 * ----------------
 * Manages Spine win animations overlaid on symbol positions.
 * Creates Spine instances on demand, plays the correct animation
 * for each symbol, and cleans up when done.
 *
 * Usage:
 *   animator.playWin(symbolId, targetContainer, width, height)
 *   animator.stopAll()
 */

/** Maps game symbol IDs to their Spine animation names */
const SYMBOL_ANIM_MAP: Record<string, string> = {
  // Gems
  gem_red: "symbol_match_glow_loop/symbol_match_glow_red",
  gem_blue: "symbol_match_glow_loop/symbol_match_glow_blue",
  gem_green: "symbol_match_glow_loop/symbol_match_glow_green",
  // Cards
  card_a: "symbol_match_glow_loop/symbol_match_glow_a",
  card_j: "symbol_match_glow_loop/symbol_match_glow_j",
  card_k: "symbol_match_glow_loop/symbol_match_glow_k",
  card_q: "symbol_match_glow_loop/symbol_match_glow_q",
  // Special
  wild: "wild/wild_match",
  // Multipliers
  mult_1x: "Flower_match_loop/symbol_match_glow_1x",
  mult_2x: "Flower_match_loop/symbol_match_glow_2x",
  mult_3x: "Flower_match_loop/symbol_match_glow_3x",
  mult_5x: "Flower_match_loop/symbol_match_glow_5x",
  mult_10x: "Flower_match_loop/symbol_match_glow_10x",
  mult_15x: "Flower_match_loop/symbol_match_glow_15x",
};

export class SymbolAnimator {
  private assetLoader: AssetLoader;
  private spineAlias: string;
  private activeSpines: Spine[] = [];

  constructor(assetLoader: AssetLoader, spineAlias = "spine-symbol") {
    this.assetLoader = assetLoader;
    this.spineAlias = spineAlias;
  }

  /**
   * Check if a symbol has a Spine win animation.
   */
  hasAnimation(symbolId: string): boolean {
    return symbolId in SYMBOL_ANIM_MAP;
  }

  /**
   * Play a win animation on a target container (typically a SymbolView).
   * The Spine instance is added as a child centered over the symbol.
   *
   * @param symbolId - Game symbol ID (e.g., "gem_red")
   * @param target - Container to overlay the animation on
   * @param width - Symbol display width (for scaling)
   * @param height - Symbol display height (for scaling)
   * @param loop - Whether to loop the animation (default: true)
   * @returns The Spine instance, or null if no animation exists
   */
  playWin(
    symbolId: string,
    target: Container,
    width: number,
    height: number,
    loop = true,
  ): Spine | null {
    const animName = SYMBOL_ANIM_MAP[symbolId];
    if (!animName) return null;

    // pixi-spine caches as { spineData: ISkeletonData, spineAtlas }
    const resource = this.assetLoader.getAsset<{ spineData: ISkeletonData }>(this.spineAlias);
    const skeletonData = resource?.spineData ?? null;
    if (!skeletonData) {
      console.warn(`[ANIM] Spine skeleton '${this.spineAlias}' not loaded`);
      return null;
    }

    const spine = new Spine(skeletonData);

    // Scale to fit the symbol cell
    const bounds = spine.skeleton.data.width;
    const boundsH = spine.skeleton.data.height;
    const scaleX = width / bounds;
    const scaleY = height / boundsH;
    const scale = Math.min(scaleX, scaleY);
    spine.scale.set(scale);

    // Center over the symbol
    spine.position.set(width / 2, height / 2);

    // Play the animation
    spine.state.setAnimation(0, animName, loop);
    spine.autoUpdate = true;

    target.addChild(spine);
    this.activeSpines.push(spine);

    console.log(`[ANIM] Playing '${animName}' for symbol '${symbolId}'`);
    return spine;
  }

  /**
   * Stop and remove all active Spine animations.
   */
  stopAll(): void {
    for (const spine of this.activeSpines) {
      spine.state.clearTracks();
      spine.autoUpdate = false;
      if (spine.parent) {
        spine.parent.removeChild(spine);
      }
      spine.destroy();
    }
    this.activeSpines = [];
  }
}
