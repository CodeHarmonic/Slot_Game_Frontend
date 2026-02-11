/**
 * GameServices
 * ----------------
 * Groups core game dependencies into a single injectable object.
 * This reduces constructor parameter count and makes dependencies explicit.
 *
 * Usage:
 *   const services: GameServices = {
 *     stateMachine,
 *     eventBus,
 *     timelineManager,
 *     socketService,
 *   };
 *   const controller = new GameController(services, models);
 *
 * Benefits:
 * - Fewer constructor parameters (easier to read/maintain)
 * - Clear separation of concerns (services vs models)
 * - Easy to extend without breaking existing code
 * - Better testability (mock the services object)
 */

import type { GameStateMachine } from "./GameStateMachine";
import type { EventBus } from "./EventBus";
import type { TimelineManager } from "./TimelineManager";
import type { SocketService } from "../services/SocketService";

/**
 * Core services that manage game flow and communication
 */
export interface GameServices {
  stateMachine: GameStateMachine;
  eventBus: EventBus;
  timelineManager: TimelineManager;
  socketService: SocketService;
}

/**
 * Models that hold game state
 */
import type { GameStateModel } from "../model/GameStateModel";
import type { PlayerModel } from "../model/PlayerModel";
import type { SpinResultModel } from "../model/SpinResultModel";
import type { ExtraBetModel } from "../model/ExtraBetModel";

export interface GameModels {
  gameState: GameStateModel;
  player: PlayerModel;
  spinResult: SpinResultModel;
  extraBet?: ExtraBetModel;
}

/**
 * HUD Dependencies
 * ----------------
 * Groups HUD dependencies to reduce constructor parameters.
 */
import type { AssetLoader } from "../assets/AssetLoader";

export interface HUDModels {
  player: PlayerModel;
  gameState: GameStateModel;
  extraBet?: ExtraBetModel;
}

export interface HUDCallbacks {
  onSpinClick: () => void;
  onBetChange: (bet: number) => void;
}

export interface HUDDeps {
  models: HUDModels;
  callbacks: HUDCallbacks;
  assetLoader: AssetLoader;
  width: number;
}
