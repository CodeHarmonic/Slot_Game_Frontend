/**
 * FeatureRegistry
 * ----------------
 * Central registry for game features.
 *
 * Manages feature lifecycle:
 * - Registration
 * - Initialization
 * - Event coordination
 * - Spin request/result hooks
 *
 * Usage:
 *   const registry = new FeatureRegistry();
 *   registry.register(new ExtraBetFeature(config));
 *   registry.register(new AutoSpinFeature());
 *   registry.initAll(deps);
 *   registry.attachAllUI(hudContainer, overlayContainer);
 */

import type { Container } from "pixi.js";
import type { BaseFeature, FeatureDeps, SpinRequest, SpinResult } from "./BaseFeature";

export class FeatureRegistry {
  private features: Map<string, BaseFeature> = new Map();
  private initialized = false;

  /**
   * Register a feature.
   * Must be called before initAll().
   */
  register(feature: BaseFeature): void {
    if (this.initialized) {
      console.warn(`[FeatureRegistry] Cannot register "${feature.id}" after initialization`);
      return;
    }

    if (this.features.has(feature.id)) {
      console.warn(`[FeatureRegistry] Feature "${feature.id}" already registered, replacing`);
    }

    this.features.set(feature.id, feature);
    console.log(`[FeatureRegistry] Registered feature: ${feature.id} (${feature.name})`);
  }

  /**
   * Get a feature by ID.
   * @returns The feature or undefined if not found
   */
  get<T extends BaseFeature>(id: string): T | undefined {
    return this.features.get(id) as T | undefined;
  }

  /**
   * Check if a feature is registered.
   */
  has(id: string): boolean {
    return this.features.has(id);
  }

  /**
   * Get all registered features.
   */
  getAll(): BaseFeature[] {
    return Array.from(this.features.values());
  }

  /**
   * Initialize all registered features.
   * Called once after all features are registered.
   */
  initAll(deps: FeatureDeps): void {
    if (this.initialized) {
      console.warn("[FeatureRegistry] Already initialized");
      return;
    }

    console.log(`[FeatureRegistry] Initializing ${this.features.size} features...`);

    for (const feature of this.features.values()) {
      try {
        feature.init(deps);
        console.log(`[FeatureRegistry] Initialized: ${feature.id}`);
      } catch (error) {
        console.error(`[FeatureRegistry] Failed to initialize ${feature.id}:`, error);
      }
    }

    this.initialized = true;
  }

  /**
   * Attach UI for all features.
   * Called after initAll().
   */
  attachAllUI(hudContainer: Container, overlayContainer: Container): void {
    for (const feature of this.features.values()) {
      if (feature.attachUI) {
        try {
          feature.attachUI(hudContainer, overlayContainer);
          console.log(`[FeatureRegistry] Attached UI: ${feature.id}`);
        } catch (error) {
          console.error(`[FeatureRegistry] Failed to attach UI for ${feature.id}:`, error);
        }
      }
    }
  }

  /**
   * Run all features' modifySpinRequest hooks.
   * Each feature can modify the request in sequence.
   */
  modifySpinRequest(request: SpinRequest): SpinRequest {
    let modifiedRequest = { ...request };

    for (const feature of this.features.values()) {
      if (feature.isEnabled && feature.modifySpinRequest) {
        modifiedRequest = feature.modifySpinRequest(modifiedRequest);
      }
    }

    return modifiedRequest;
  }

  /**
   * Run all features' handleSpinResult hooks.
   * Waits for all async handlers to complete.
   */
  async handleSpinResult(result: SpinResult): Promise<void> {
    const promises: Promise<void>[] = [];

    for (const feature of this.features.values()) {
      if (feature.isEnabled && feature.handleSpinResult) {
        const maybePromise = feature.handleSpinResult(result);
        if (maybePromise instanceof Promise) {
          promises.push(maybePromise);
        }
      }
    }

    if (promises.length > 0) {
      await Promise.all(promises);
    }
  }

  /**
   * Run all features' onSpinComplete hooks.
   */
  onSpinComplete(): void {
    for (const feature of this.features.values()) {
      if (feature.isEnabled && feature.onSpinComplete) {
        feature.onSpinComplete();
      }
    }
  }

  /**
   * Reset all features.
   */
  resetAll(): void {
    for (const feature of this.features.values()) {
      feature.reset();
    }
  }

  /**
   * Destroy all features and clear registry.
   */
  destroy(): void {
    for (const feature of this.features.values()) {
      if (feature.destroy) {
        feature.destroy();
      }
    }
    this.features.clear();
    this.initialized = false;
  }
}
