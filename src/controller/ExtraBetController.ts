/**
 * ExtraBetController
 * ----------------
 * Manages Extra Bet feature toggle and visual updates.
 *
 * Responsibilities:
 * - Toggle Extra Bet mode on/off
 * - Update multiplier reel visuals (remove 1x when ON)
 * - Store/restore original symbols when toggling
 * - Clear saved state when spin starts
 *
 * This controller is game-specific and wired in main.ts.
 * It demonstrates the pattern for future feature controllers.
 */

import type { ExtraBetModel } from "../model/ExtraBetModel";
import type { GameDefinition } from "../config/GameDefinition";
import type { Scene } from "../view/Scene";
import type { EventBus } from "../core/EventBus";
import { GameEvent } from "../core/types";

export interface ExtraBetControllerDeps {
  model: ExtraBetModel;
  scene: Scene;
  gameDef: GameDefinition;
  eventBus: EventBus;
}

export class ExtraBetController {
  private model: ExtraBetModel;
  private scene: Scene;
  private gameDef: GameDefinition;
  private eventBus: EventBus;

  // Saved state for restore on toggle-off
  private savedMultiplierSymbols: string[] | null = null;

  constructor(deps: ExtraBetControllerDeps) {
    this.model = deps.model;
    this.scene = deps.scene;
    this.gameDef = deps.gameDef;
    this.eventBus = deps.eventBus;

    this.registerEvents();
  }

  private registerEvents(): void {
    // Clear saved symbols when spin starts (server result sets final symbols)
    this.eventBus.on(GameEvent.SPIN_STARTED, () => {
      this.savedMultiplierSymbols = null;
    });
  }

  /**
   * Get current Extra Bet state
   */
  get isActive(): boolean {
    return this.model.isActive;
  }

  /**
   * Toggle Extra Bet mode and update visuals.
   * Returns the new state.
   */
  toggle(): boolean {
    const wasActive = this.model.isActive;
    this.model.toggle();

    this.updateMultiplierReelVisual(wasActive);

    console.log(`[ExtraBetController] Extra Bet toggled: ${this.model.isActive ? "ON" : "OFF"}`);
    return this.model.isActive;
  }

  /**
   * Update multiplier reel display based on Extra Bet state.
   * - ON: Remove 1x symbols, save original state
   * - OFF: Restore original symbols if saved
   */
  private updateMultiplierReelVisual(wasActive: boolean): void {
    if (!this.gameDef.multiplier || !this.gameDef.extraBet) {
      return;
    }

    const multiplierReelIndex = this.gameDef.multiplier.reelIndex;
    const extraBetPool = this.gameDef.extraBet.multiplierPool;
    const fullPool = this.gameDef.reels[multiplierReelIndex].symbolPool;

    if (this.model.isActive && !wasActive) {
      // Turning ON: save current symbols before replacing
      this.savedMultiplierSymbols = this.scene.getReelSymbols(multiplierReelIndex);

      // Replace any 1x symbols with valid Extra Bet symbols
      this.scene.updateReelSymbols(multiplierReelIndex, extraBetPool);

      // Update pool for spin animation (no 1x during spin)
      this.scene.setReelSymbolPool(multiplierReelIndex, extraBetPool);

    } else if (!this.model.isActive && wasActive) {
      // Turning OFF: restore original symbols if saved (no spin occurred)
      if (this.savedMultiplierSymbols) {
        this.scene.setReelSymbols(multiplierReelIndex, this.savedMultiplierSymbols);
        this.savedMultiplierSymbols = null;
      }

      // Restore full symbol pool for spin animation
      this.scene.setReelSymbolPool(multiplierReelIndex, fullPool);
    }
  }

  /**
   * Clear any saved state.
   * Called when game resets or on spin completion.
   */
  clearSavedState(): void {
    this.savedMultiplierSymbols = null;
  }
}
