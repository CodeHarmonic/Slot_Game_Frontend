/**
 * BaseFeature
 * ----------------
 * Interface for all game features (Extra Bet, Auto-Spin, Jackpot, Free Spins, etc.)
 *
 * Features are self-contained units that:
 * - Have their own state (model)
 * - React to game events
 * - Can modify spin requests
 * - Can handle spin results
 * - Can attach their own UI
 *
 * Lifecycle:
 * 1. Feature created with config from GameDefinition
 * 2. init() called with dependencies
 * 3. attachUI() called to add visual components
 * 4. modifySpinRequest() called before each spin
 * 5. handleSpinResult() called after each spin
 * 6. reset() called when game resets
 */

import type { Container } from "pixi.js";
import type { EventBus } from "../EventBus";
import type { GameDefinition } from "../../config/GameDefinition";
import type { Scene } from "../../view/Scene";
import type { GameController } from "../../controller/GameController";

/**
 * Dependencies passed to features during init
 */
export interface FeatureDeps {
  eventBus: EventBus;
  gameDef: GameDefinition;
  scene: Scene;
  gameController: GameController;
}

/**
 * Spin request that features can modify
 */
export interface SpinRequest {
  baseBet: number;
  extraBet: boolean;
  // Features can add their own fields
  [key: string]: unknown;
}

/**
 * Spin result from server
 */
export interface SpinResult {
  reelStops: string[][];
  totalWin: number;
  multiplier: number;
  winLines: Array<{
    lineId: number;
    symbol: string;
    count: number;
    winAmount: number;
  }>;
  // Features can read their own fields
  [key: string]: unknown;
}

/**
 * Base interface for all features
 */
export interface BaseFeature {
  /** Unique feature identifier */
  readonly id: string;

  /** Human-readable name */
  readonly name: string;

  /** Whether this feature is currently enabled */
  readonly isEnabled: boolean;

  /**
   * Initialize the feature with dependencies.
   * Called once after creation.
   */
  init(deps: FeatureDeps): void;

  /**
   * Attach UI components to the game.
   * Called after init, provides container for feature UI.
   * @param hudContainer - Container for HUD elements
   * @param overlayContainer - Container for overlay elements (popups, etc.)
   */
  attachUI?(hudContainer: Container, overlayContainer: Container): void;

  /**
   * Modify the spin request before sending to server.
   * Features can add flags, modify bet, etc.
   * @returns Modified request
   */
  modifySpinRequest?(request: SpinRequest): SpinRequest;

  /**
   * Handle spin result from server.
   * Features can trigger animations, update state, etc.
   * @returns Promise that resolves when feature handling is complete
   */
  handleSpinResult?(result: SpinResult): void | Promise<void>;

  /**
   * Called when spin completes (after animations).
   * Features can trigger next actions (auto-spin, etc.)
   */
  onSpinComplete?(): void;

  /**
   * Reset feature state.
   * Called when game returns to IDLE.
   */
  reset(): void;

  /**
   * Clean up resources.
   * Called when feature is unregistered.
   */
  destroy?(): void;
}
