import { Container } from "pixi.js";
import { Spine } from "pixi-spine";
import type { AssetLoader } from "../../assets/AssetLoader";

/**
 * SpineView
 * ----------------
 * Wrapper for displaying Spine animations.
 * Handles loading, playing, and managing Spine animation states.
 */
export class SpineView extends Container {
  private spine: Spine | null = null;
  private assetLoader: AssetLoader;

  constructor(assetLoader: AssetLoader) {
    super();
    this.assetLoader = assetLoader;
    console.log("[VIEW] SpineView - Created");
  }

  /**
   * Load and display a Spine animation by alias
   */
  async loadSpine(alias: string): Promise<boolean> {
    console.log(`[VIEW] SpineView - Loading Spine: ${alias}`);
    console.log(`[VIEW] SpineView - Loaded bundles:`, this.assetLoader.getLoadedBundles());

    try {
      const spineData = this.assetLoader.getAsset(alias);

      if (!spineData) {
        console.warn(`[VIEW] SpineView - Spine data '${alias}' not found in cache`);
        return false;
      }

      console.log(`[VIEW] SpineView - Spine data type:`, typeof spineData);
      console.log(`[VIEW] SpineView - Spine data constructor:`, spineData?.constructor?.name);

      // pixi-spine can return data in different formats depending on version
      // Try to get the skeleton data from the loaded asset
      let skeletonData = spineData;

      // If it's wrapped in an object with spineData property
      if (spineData.spineData) {
        console.log(`[VIEW] SpineView - Using spineData property`);
        skeletonData = spineData.spineData;
      }

      // Create Spine instance from loaded data
      console.log(`[VIEW] SpineView - Creating Spine instance...`);
      this.spine = new Spine(skeletonData);
      this.addChild(this.spine);

      console.log(`[VIEW] SpineView - Spine '${alias}' created successfully`);
      console.log(`[VIEW] SpineView - Spine bounds:`, this.spine.getBounds());
      console.log(`[VIEW] SpineView - Available animations:`, this.getAnimationNames());

      return true;
    } catch (error) {
      console.error(`[VIEW] SpineView - Failed to load Spine '${alias}':`, error);
      if (error instanceof Error) {
        console.error(`[VIEW] SpineView - Error message:`, error.message);
      }
      return false;
    }
  }

  /**
   * Play an animation by name
   */
  play(animationName: string, loop = true, trackIndex = 0): void {
    if (!this.spine) {
      console.warn("[VIEW] SpineView - No Spine loaded, cannot play animation");
      return;
    }

    console.log(`[VIEW] SpineView - Playing animation: ${animationName} (loop: ${loop})`);

    try {
      this.spine.state.setAnimation(trackIndex, animationName, loop);
    } catch (error) {
      console.error(`[VIEW] SpineView - Failed to play '${animationName}':`, error);
    }
  }

  /**
   * Add an animation to the queue
   */
  queue(animationName: string, loop = false, delay = 0, trackIndex = 0): void {
    if (!this.spine) {
      console.warn("[VIEW] SpineView - No Spine loaded, cannot queue animation");
      return;
    }

    console.log(`[VIEW] SpineView - Queueing animation: ${animationName}`);
    this.spine.state.addAnimation(trackIndex, animationName, loop, delay);
  }

  /**
   * Stop all animations
   */
  stop(): void {
    if (!this.spine) return;

    console.log("[VIEW] SpineView - Stopping animations");
    this.spine.state.clearTracks();
  }

  /**
   * Get list of available animation names
   */
  getAnimationNames(): string[] {
    if (!this.spine) return [];

    return this.spine.spineData.animations.map((anim) => anim.name);
  }

  /**
   * Set animation speed (timeScale)
   */
  setSpeed(speed: number): void {
    if (!this.spine) return;

    this.spine.state.timeScale = speed;
  }

  /**
   * Clean up resources
   */
  destroy(): void {
    if (this.spine) {
      this.removeChild(this.spine);
      this.spine.destroy();
      this.spine = null;
    }
    super.destroy();
  }
}
