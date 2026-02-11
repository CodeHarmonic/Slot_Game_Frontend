# Architecture Guide

This document explains the architecture of the slot game framework in detail.

## Table of Contents

1. [Overview](#overview)
2. [Core Patterns](#core-patterns)
3. [Layer Breakdown](#layer-breakdown)
4. [Data Flow](#data-flow)
5. [Key Components](#key-components)
6. [Dependency Injection](#dependency-injection)
7. [State Management](#state-management)
8. [Event System](#event-system)
9. [Tech Debt & Future Work](#tech-debt--future-work)

---

## Overview

The framework follows a **layered architecture** with clear separation of concerns:

```
┌────────────────────────────────────────────────────────────┐
│                    main.ts (Composition Root)               │
│                    - Creates all components                 │
│                    - Wires dependencies                     │
│                    - NO business logic                      │
└────────────────────────────┬───────────────────────────────┘
                             │
      ┌──────────────────────┼──────────────────────┐
      │                      │                      │
      ▼                      ▼                      ▼
┌───────────┐          ┌───────────┐          ┌───────────┐
│ CONTROLLER│          │   MODEL   │          │   VIEW    │
│───────────│          │───────────│          │───────────│
│ - Handles │◄────────►│ - State   │◄────────►│ - Renders │
│   actions │  reads/  │ - Rules   │  reads   │ - User    │
│ - Updates │  writes  │ - Data    │          │   input   │
│   models  │          │           │          │           │
└─────┬─────┘          └───────────┘          └─────┬─────┘
      │                                             │
      │         ┌─────────────────────┐             │
      └────────►│      EventBus       │◄────────────┘
                │ (pub/sub messaging) │
                └─────────────────────┘
```

### Why This Architecture?

| Goal | How We Achieve It |
|------|-------------------|
| Easy to understand | Clear layers, explicit dependencies |
| Easy to test | Constructor injection, no singletons |
| Easy to extend | Event-driven, config-based |
| Junior-friendly | Patterns are simple, well-documented |

---

## Core Patterns

### 1. Config-Driven Design

Games are defined by **data**, not code. All game-specific values live in `GameDefinition`:

```typescript
// src/games/fortune-gems.ts
export const fortuneGemsDef: GameDefinition = {
  name: "Fortune Gems",
  reelCount: 4,
  visibleRows: 3,
  symbols: { ... },
  reels: [ ... ],
  payLines: [ ... ],
  paytable: { ... },
  // Feature configs
  multiplier: { reelIndex: 3, values: { ... } },
  extraBet: { costMultiplier: 1.5, multiplierPool: [...] },
};
```

**Benefits:**
- Junior devs can create new games without touching core code
- Easy to A/B test different configurations
- Clean separation of data and logic

### 2. Constructor Injection (DI)

Dependencies are passed explicitly via constructor, never imported or created internally:

```typescript
// Good: Dependencies passed in
class GameController {
  constructor(services: GameServices, models: GameModels) {
    this.services = services;
    this.models = models;
  }
}

// Bad: Hidden dependencies
class GameController {
  private eventBus = new EventBus(); // Creates its own!
}
```

**Benefits:**
- Easy to test (mock dependencies)
- Clear what each class needs
- No hidden coupling

### 3. Event-Driven Communication

Components communicate via events, not direct method calls:

```typescript
// Publisher (doesn't know who listens)
eventBus.emit(GameEvent.SPIN_STARTED);

// Subscriber (doesn't know who publishes)
eventBus.on(GameEvent.SPIN_STARTED, () => {
  timelineManager.play(new SpinTimeline(scene));
});
```

**Benefits:**
- Loose coupling between components
- Easy to add new listeners without changing publisher
- Great for animations and UI updates

### 4. State Machine

Game flow controlled by explicit states:

```
IDLE ──spin()──> SPINNING ──applyResult()──> RESULT ──reset()──> IDLE
```

**States:**
- `IDLE`: Player can interact (bet, spin, toggle features)
- `SPINNING`: Reels are moving, input disabled
- `RESULT`: Showing win animation, processing payout

**Benefits:**
- Impossible to be in invalid state
- Easy to debug (just check current state)
- Clear transition rules

### 5. Dirty-Checking Updates

HUD only re-renders when values actually change:

```typescript
update(): void {
  const balance = this.playerModel.balance;
  if (balance !== this.cachedBalance) {
    this.cachedBalance = balance;
    this.balanceValue.text = balance.toFixed(2);
  }
  // Only updates text when balance changes
}
```

**Benefits:**
- Avoids unnecessary DOM/WebGL updates
- Better performance
- Each frame is O(1) not O(n)

---

## Layer Breakdown

### Controller Layer

**Purpose:** Handle user actions and coordinate flow.

| File | Responsibility |
|------|----------------|
| `GameController.ts` | Main game flow: spin, result handling, reset |

**Pattern:** Controllers receive events, update models, trigger state transitions.

### Features Layer

**Purpose:** Self-contained game features with their own state, UI, and logic.

| File | Feature |
|------|---------|
| `ExtraBetFeature.ts` | Extra Bet mode (+50% cost, 2x+ multiplier) |
| `AutoSpinFeature.ts` | Automatic spinning with stop conditions |

**Pattern:** Features implement `BaseFeature` interface, registered with `FeatureRegistry`.

```typescript
// Controller pattern
spin(): void {
  if (!gameState.canSpin()) return;      // 1. Check rules
  player.deductAmount(effectiveBet);     // 2. Update model
  socketService.requestSpin(bet);        // 3. Call service
  stateMachine.spin();                   // 4. Transition state
}
```

### Model Layer

**Purpose:** Hold state and enforce business rules.

| File | What It Holds |
|------|---------------|
| `GameStateModel.ts` | Current bet, can-spin rules (reads state from StateMachine) |
| `PlayerModel.ts` | Balance, last win |
| `SpinResultModel.ts` | Reel stops, win lines, total win |

**Note:** Feature-specific state (Extra Bet, Auto-Spin) lives in the features themselves.

**Pattern:** Models are read by views, written by controllers. They don't call other layers.

### View Layer

**Purpose:** Render visuals and capture user input.

| File | Renders |
|------|---------|
| `Scene.ts` | Root container, coordinates win presentation |
| `ReelContainer.ts` | All reels as a group |
| `Reel.ts` | Single reel column with spin animation |
| `SymbolView.ts` | Individual symbol with highlight/dim effects |
| `HUD.ts` | Balance, bet, win display, spin button |

**Pattern:** Views read from models, emit events on user input. Never modify models directly.

### Service Layer

**Purpose:** External communication.

| File | Does |
|------|------|
| `SocketService.ts` | WebSocket connection, send/receive messages |
| `AssetLoader.ts` | Load and cache game assets |

**Pattern:** Services are stateless adapters. They translate between our code and external systems.

---

## Data Flow

### Spin Flow (Happy Path)

```
1. User clicks Spin button
   └── HUD fires onSpinClick callback

2. main.ts callback calls gameController.spin()
   └── Controller validates via model
   └── Controller deducts bet
   └── Controller calls socketService.requestSpin()
   └── Controller calls stateMachine.spin()

3. StateMachine emits STATE_CHANGED: SPINNING
   └── GameStateModel updates state
   └── main.ts creates SpinTimeline
   └── Reels start spinning animation

4. Server sends result via WebSocket
   └── SocketService emits RESULT_RECEIVED
   └── GameController receives event
   └── Updates models with result data
   └── Calls timelineManager.stopCurrent()

5. Reels stop animation
   └── Scene calls onReelsStopped callback

6. main.ts handles win presentation
   └── Calls scene.showWin() if win
   └── Waits for animation complete
   └── Calls gameController.reset()
   └── State returns to IDLE
```

### Extra Bet Toggle Flow

```
1. User clicks Extra Bet button
   └── HUD fires onExtraBetToggle callback

2. main.ts callback calls extraBetFeature.toggle()
   └── Feature checks if in IDLE state
   └── Feature saves current multiplier symbols (if turning ON)
   └── Feature updates visual (replace 1x with valid symbols)
   └── Feature updates symbol pool for future spins
   └── Feature fires onToggle callback

3. main.ts updates HUD
   └── hud.setExtraBetActive(extraBetFeature.isActive)
   └── HUD updates toggle visual (green when ON)
```

### Auto-Spin Flow

```
1. User clicks Auto-Spin button
   └── HUD fires onAutoSpinClick callback

2. main.ts callback calls autoSpinFeature.handleButtonClick()
   └── If already running: stop auto-spin
   └── If IDLE: show config panel

3. User configures and clicks Start
   └── Panel fires onStart callback
   └── Feature starts with config
   └── Feature triggers first spin

4. After each spin completes
   └── main.ts calls autoSpinFeature.triggerNextSpin()
   └── Feature checks stop conditions
   └── If should continue: triggers next spin after delay
   └── Feature updates HUD counter via onCountChange callback
```

---

## Key Components

### GameServices Interface

Groups core dependencies for cleaner constructors:

```typescript
// src/core/GameServices.ts
export interface GameServices {
  stateMachine: GameStateMachine;
  eventBus: EventBus;
  timelineManager: TimelineManager;
  socketService: SocketService;
}

export interface GameModels {
  gameState: GameStateModel;
  player: PlayerModel;
  spinResult: SpinResultModel;
  extraBet?: ExtraBetModel;
}

export interface HUDDeps {
  models: { player, gameState, extraBet? };
  callbacks: { onSpinClick, onBetChange };
  assetLoader: AssetLoader;
  width: number;
}

// Usage in controller
constructor(services: GameServices, models: GameModels) {
  // 2 params instead of 8!
}
```

### EventBus

Simple pub/sub with type-safe events:

```typescript
// Define events in types.ts
export enum GameEvent {
  SPIN_STARTED = "spin_started",
  RESULT_RECEIVED = "result_received",
  STATE_CHANGED = "state_changed",
}

// Emit events
eventBus.emit(GameEvent.SPIN_STARTED);
eventBus.emit(GameEvent.STATE_CHANGED, { prev: "IDLE", next: "SPINNING" });

// Listen for events
eventBus.on(GameEvent.RESULT_RECEIVED, (data) => {
  console.log("Got result:", data);
});
```

### GameStateMachine

Controls valid state transitions:

```typescript
// Current states
type GameState = "IDLE" | "SPINNING" | "RESULT";

// Valid transitions
spin(): IDLE -> SPINNING
applyResult(): SPINNING -> RESULT
reset(): RESULT -> IDLE
```

Emits `STATE_CHANGED` event on every transition.

---

## Dependency Injection

### Why We Use It

1. **Testability**: Mock services in tests
2. **Clarity**: See what each class needs
3. **Flexibility**: Swap implementations easily

### How It Works

```
main.ts creates everything:

  const eventBus = new EventBus();
  const stateMachine = new GameStateMachine(eventBus);
  ...

  const services: GameServices = { stateMachine, eventBus, ... };
  const models: GameModels = { gameState, player, ... };

  const gameController = new GameController(services, models);
```

**Rule:** Only `main.ts` uses `new` for core components. Controllers and views receive their dependencies.

---

## State Management

### Where State Lives

| State | Owner | Who Reads |
|-------|-------|-----------|
| Game state (IDLE/SPINNING/RESULT) | `GameStateMachine` | GameStateModel, Controllers, Views |
| Player balance | `PlayerModel` | HUD, Controllers |
| Current bet | `GameStateModel` | HUD, Controllers |
| Spin result | `SpinResultModel` | Scene, HUD |
| Extra Bet active | `ExtraBetFeature` | HUD, Controller |
| Auto-Spin config | `AutoSpinFeature` | HUD |

### Single Source of Truth

**Game State:** `GameStateMachine` is the ONLY source of truth for game state.
`GameStateModel.state` delegates to `stateMachine.getState()`:

```typescript
// GameStateModel.ts
get state(): GameState {
  return this.stateMachine?.getState() ?? GameState.IDLE;
}
```

**Other State:** Each piece has ONE owner:
- Balance: `PlayerModel` only
- Bet: `GameStateModel` only
- Features: Each feature owns its state

**Anti-pattern to avoid:**
```typescript
// Bad: Duplicate state
class HUD {
  private balance = 1000; // Duplicate of PlayerModel.balance!
}

// Bad: Duplicate game state
class GameStateModel {
  private _state = GameState.IDLE; // Duplicates StateMachine!
}
```

---

## Event System

### Event Types

| Event | Payload | When Fired |
|-------|---------|------------|
| `SPIN_STARTED` | none | Controller calls spin() |
| `RESULT_RECEIVED` | `SpinResult` | Server response arrives |
| `STATE_CHANGED` | `{ prev, next }` | State machine transitions |

### Listener Registration

```typescript
// In controller constructor
register(): void {
  eventBus.on(GameEvent.SPIN_STARTED, () => { ... });
  eventBus.on(GameEvent.RESULT_RECEIVED, (data) => { ... });
}
```

### Event Flow Debugging

Add console logs to trace events:

```typescript
eventBus.on(GameEvent.STATE_CHANGED, ({ prev, next }) => {
  console.log(`[STATE] ${prev} -> ${next}`);
});
```

---

## Feature Registry Pattern

The framework uses a **Feature Registry** for extensible game features (Extra Bet, Auto-Spin, Jackpot, Free Spins).

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    FeatureRegistry                           │
│  - register(feature)                                         │
│  - initAll(deps)                                            │
│  - modifySpinRequest(request)                               │
│  - handleSpinResult(result)                                 │
└─────────────────────────────┬───────────────────────────────┘
                              │ manages
          ┌───────────────────┼───────────────────┐
          ▼                   ▼                   ▼
   ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
   │ ExtraBet    │     │ AutoSpin    │     │ Jackpot     │
   │ Feature     │     │ Feature     │     │ Feature     │
   └─────────────┘     └─────────────┘     └─────────────┘
          │                   │                   │
          └───────────────────┴───────────────────┘
                    implements BaseFeature
```

### BaseFeature Interface

```typescript
interface BaseFeature {
  readonly id: string;
  readonly name: string;
  readonly isEnabled: boolean;

  // Lifecycle
  init(deps: FeatureDeps): void;
  attachUI?(hudContainer, overlayContainer): void;

  // Hooks
  modifySpinRequest?(request: SpinRequest): SpinRequest;
  handleSpinResult?(result: SpinResult): void | Promise<void>;
  onSpinComplete?(): void;

  // Cleanup
  reset(): void;
  destroy?(): void;
}
```

### Registering Features

```typescript
// In main.ts
const featureRegistry = new FeatureRegistry();

// Register based on game config
if (gameDef.extraBet) {
  featureRegistry.register(new ExtraBetFeature(gameDef.extraBet));
}
featureRegistry.register(new AutoSpinFeature());

// Initialize all
featureRegistry.initAll({ eventBus, gameDef, scene, gameController });
```

### Benefits

- **Self-contained**: Each feature manages its own state, UI, and logic
- **Config-driven**: Features enabled based on `GameDefinition`
- **Extensible**: Add Jackpot, Bonus, Free Spins without touching core code
- **Testable**: Features can be tested in isolation

---

## Tech Debt & Future Work

### Resolved Tech Debt

| Issue | Resolution |
|-------|------------|
| State duplication | GameStateModel now reads from StateMachine (single source of truth) |
| Auto-spin logic in main.ts | Moved to AutoSpinFeature |
| Extra Bet scattered | Consolidated in ExtraBetFeature |
| HUD has many constructor params | Now uses HUDDeps interface (1 param instead of 7) |

### Remaining Tech Debt

None! All identified tech debt has been resolved.

### Future Improvements

1. **Audio Manager**
   - Centralized sound control
   - Mute/volume settings
   - Sound pools for efficiency

2. **Responsive Resizer**
   - Handle different screen sizes
   - Orientation changes
   - Safe area calculations

3. **Animation System**
   - Centralized animation control
   - Pauseable/resumeable
   - Priority queuing

---

## Quick Reference

### Adding a New Model

1. Create `src/model/YourModel.ts`
2. Add to `GameModels` interface if needed by controller
3. Create instance in `main.ts`
4. Inject where needed

### Adding a New Event

1. Add to `GameEvent` enum in `types.ts`
2. Emit from appropriate place
3. Listen where needed

### Adding a New Controller

1. Create `src/controller/YourController.ts`
2. Define deps interface: `YourControllerDeps`
3. Create in `main.ts` and wire callbacks

### Debugging Tips

```typescript
// Log all events
Object.values(GameEvent).forEach(event => {
  eventBus.on(event, (data) => console.log(`[EVENT] ${event}`, data));
});

// Log state transitions
eventBus.on(GameEvent.STATE_CHANGED, ({ prev, next }) => {
  console.log(`[STATE] ${prev} -> ${next}`);
});
```
