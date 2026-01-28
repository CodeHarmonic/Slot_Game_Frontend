import { Assets } from "pixi.js";
import type { AssetManifest } from "./AssetManifest";

// Import pixi-spine to register Spine loader with PixiJS Assets
import "pixi-spine";

/**
 * AssetLoader
 * ----------------
 * Wrapper around PixiJS v7 Assets API for loading game assets.
 * Uses Assets.add() and Assets.load() pattern for v7 compatibility.
 * Includes pixi-spine for Spine animation support.
 */

export class AssetLoader {
  private manifest: AssetManifest;
  private loadedBundles: Set<string> = new Set();
  private basePath: string;
  private bundleAssets: Map<string, string[]> = new Map(); // bundle -> aliases

  constructor(manifest: AssetManifest, basePath = "/assets/") {
    this.manifest = manifest;
    this.basePath = basePath;
    console.log("[ASSETS] AssetLoader created with base path:", basePath);
  }

  /**
   * Initialize the loader - register all assets with PixiJS
   */
  async init(): Promise<void> {
    console.log("[ASSETS] Initializing AssetLoader...");
    console.log(`[ASSETS] Registering ${this.manifest.bundles.length} bundles`);

    // Register all assets from all bundles
    for (const bundle of this.manifest.bundles) {
      const aliases: string[] = [];

      for (const asset of bundle.assets) {
        const fullPath = this.basePath + asset.src;
        console.log(`[ASSETS] Registering: ${asset.alias} -> ${fullPath}`);
        Assets.add({ alias: asset.alias, src: fullPath });
        aliases.push(asset.alias);
      }

      // Store which aliases belong to which bundle
      this.bundleAssets.set(bundle.name, aliases);
    }

    console.log(`[ASSETS] Initialization complete - ${this.manifest.bundles.length} bundles registered`);
  }

  /**
   * Load a specific bundle by name
   */
  async loadBundle(
    bundleName: string,
    onProgress?: (progress: number) => void
  ): Promise<void> {
    if (this.loadedBundles.has(bundleName)) {
      console.log(`[ASSETS] Bundle '${bundleName}' already loaded, skipping`);
      return;
    }

    const aliases = this.bundleAssets.get(bundleName);
    if (!aliases || aliases.length === 0) {
      console.warn(`[ASSETS] Bundle '${bundleName}' not found in manifest`);
      return;
    }

    console.log(`[ASSETS] Loading bundle '${bundleName}' with ${aliases.length} assets`);

    try {
      // Load all assets in this bundle
      let loaded = 0;
      for (const alias of aliases) {
        console.log(`[ASSETS] Loading asset: ${alias}`);
        await Assets.load(alias);
        loaded++;
        const progress = loaded / aliases.length;
        console.log(`[ASSETS] Bundle '${bundleName}' progress: ${Math.round(progress * 100)}%`);
        onProgress?.(progress);
      }

      this.loadedBundles.add(bundleName);
      console.log(`[ASSETS] Bundle '${bundleName}' loaded successfully`);
    } catch (error) {
      console.error(`[ASSETS] Failed to load bundle '${bundleName}':`, error);
      throw error;
    }
  }

  /**
   * Load multiple bundles sequentially
   */
  async loadBundles(
    bundleNames: string[],
    onProgress?: (progress: number) => void
  ): Promise<void> {
    console.log(`[ASSETS] Loading ${bundleNames.length} bundles:`, bundleNames);

    for (let i = 0; i < bundleNames.length; i++) {
      await this.loadBundle(bundleNames[i], (bundleProgress) => {
        const overallProgress = (i + bundleProgress) / bundleNames.length;
        onProgress?.(overallProgress);
      });
    }

    console.log(`[ASSETS] All ${bundleNames.length} bundles loaded`);
  }

  /**
   * Unload a bundle to free memory
   */
  async unloadBundle(bundleName: string): Promise<void> {
    if (!this.loadedBundles.has(bundleName)) {
      console.warn(`[ASSETS] Bundle '${bundleName}' is not loaded, cannot unload`);
      return;
    }

    const aliases = this.bundleAssets.get(bundleName);
    if (aliases) {
      console.log(`[ASSETS] Unloading bundle: ${bundleName}`);
      for (const alias of aliases) {
        Assets.unload(alias);
      }
      this.loadedBundles.delete(bundleName);
      console.log(`[ASSETS] Bundle '${bundleName}' unloaded`);
    }
  }

  /**
   * Get a loaded asset by its alias
   */
  getAsset<T = any>(alias: string): T {
    const asset = Assets.cache.get(alias);
    if (!asset) {
      console.warn(`[ASSETS] Asset '${alias}' not found in cache. Make sure its bundle is loaded.`);
    }
    return asset;
  }

  /**
   * Check if a bundle is loaded
   */
  isBundleLoaded(bundleName: string): boolean {
    return this.loadedBundles.has(bundleName);
  }

  /**
   * Get list of all loaded bundles
   */
  getLoadedBundles(): string[] {
    return Array.from(this.loadedBundles);
  }

  /**
   * Background load a bundle without blocking
   */
  backgroundLoadBundle(bundleName: string): void {
    console.log(`[ASSETS] Background loading bundle: ${bundleName}`);

    this.loadBundle(bundleName)
      .then(() => {
        console.log(`[ASSETS] Background load complete: ${bundleName}`);
      })
      .catch((error) => {
        console.error(`[ASSETS] Background load failed for '${bundleName}':`, error);
      });
  }
}
