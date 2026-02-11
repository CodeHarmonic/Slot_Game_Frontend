/**
 * GameController
 * ----------------
 * Central controller that orchestrates game flow.
 *
 * Responsibilities:
 * - Handle spin requests
 * - Process server results
 * - Update models with new state
 * - Drive state machine transitions
 *
 * Pattern: Uses grouped dependencies (GameServices, GameModels)
 * for cleaner constructor and easier testing.
 */

import type { GameServices, GameModels } from "../core/GameServices";
import { GameEvent } from "../core/types";

export class GameController {
  private services: GameServices;
  private models: GameModels;

  constructor(services: GameServices, models: GameModels) {
    this.services = services;
    this.models = models;
    this.register();
  }

  private register(): void {
    const { eventBus } = this.services;

    eventBus.on(GameEvent.SPIN_STARTED, () => {
      console.log("[CONTROLLER] GameController - Received SPIN_STARTED event");
    });

    eventBus.on(GameEvent.RESULT_RECEIVED, (data) => {
      console.log("[CONTROLLER] GameController - Received RESULT_RECEIVED event from socket with data:", data);

      // 1. Transition state from SPINNING to RESULT
      this.services.stateMachine.applyResult();

      // 2. Update models with result data
      this.models.gameState.applyResult(data);
      this.models.spinResult.applyResult(data);
      this.models.player.applyWin(data.totalWin ?? 0);

      console.log(`[CONTROLLER] Win: ${data.totalWin}, Multiplier: ${data.multiplier}x, Balance: ${this.models.player.balance}`);

      // 3. Stop the timeline with the result (drives reel stop animation)
      // Reset to IDLE is handled by the onReelsStopped callback (wired in main.ts)
      this.services.timelineManager.stopCurrent(data);
    });

    // Note: STATE_CHANGED is handled by GameStateModel reading from StateMachine directly
    // (single source of truth - no duplicate state storage)
  }

  /**
   * Initiate a spin.
   * Validates balance, deducts bet, and sends request to server.
   */
  spin(): void {
    const { gameState, player, spinResult, extraBet } = this.models;

    // 1. Ask Model (rules)
    if (!gameState.canSpin()) {
      console.log(`[CONTROLLER] Cannot spin (state: ${this.services.stateMachine.getState()}, balance: ${player.balance})`);
      return;
    }

    // 2. Calculate effective bet (includes Extra Bet cost if active)
    const baseBet = gameState.bet;
    const extraBetActive = extraBet?.isActive ?? false;
    const effectiveBet = extraBet?.getEffectiveBet(baseBet) ?? baseBet;

    // 3. Check balance covers effective bet
    if (player.balance < effectiveBet) {
      console.log(`[CONTROLLER] Cannot spin - balance ${player.balance} < effective bet ${effectiveBet}`);
      return;
    }

    // 4. Deduct effective bet from balance
    player.deductAmount(effectiveBet);
    gameState.deductBet(); // Still track base bet for model state

    // 5. Reset previous result
    spinResult.reset();

    // 6. Request spin from backend via WebSocket (send base bet + extraBet flag)
    this.services.socketService.requestSpin(baseBet, extraBetActive);
    console.log(`[CONTROLLER] Spin requested - baseBet: ${baseBet}, extraBet: ${extraBetActive}, deducted: ${effectiveBet}`);

    // 7. Drive flow - triggers STATE_CHANGED -> SPINNING
    this.services.stateMachine.spin();
  }

  /**
   * Reset game to IDLE state after spin completes.
   */
  reset(): void {
    this.models.gameState.resetRound();
    this.models.player.resetRound();
    this.models.spinResult.reset();
    this.services.stateMachine.reset();
  }

  /**
   * Get current game state.
   */
  getState(): string {
    return this.services.stateMachine.getState();
  }
}
