# Slot Game Framework

A config-driven PixiJS v7 slot game framework built with TypeScript.

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Type check
npm run typecheck
```

## Tech Stack

| Technology | Purpose |
|------------|---------|
| PixiJS 7.x | 2D WebGL rendering |
| TypeScript | Type-safe development |
| Vite | Fast build tool and dev server |
| Socket.IO | Real-time backend communication |

## Project Structure

```
src/
  main.ts                   # Composition root (wires everything together)

  config/
    GameDefinition.ts       # Game config types & layout derivation

  games/
    fortune-gems.ts         # Example game definition (copy this for new games)

  core/
    EventBus.ts             # Pub/sub event system
    GameStateMachine.ts     # IDLE -> SPINNING -> RESULT -> IDLE (single source of truth)
    TimelineManager.ts      # Animation sequencing
    GameServices.ts         # Dependency grouping interfaces
    WinEvaluator.ts         # Client-side win calculation
    types.ts                # Shared enums and types
    features/
      BaseFeature.ts        # Feature interface
      FeatureRegistry.ts    # Feature management
    timelines/
      SpinTimeline.ts       # Spin animation timeline

  controller/
    GameController.ts       # Main game flow controller

  features/                 # Game features (self-contained)
    ExtraBetFeature.ts      # Extra Bet mode (+50% cost, 2x+ multiplier)
    AutoSpinFeature.ts      # Auto-spin with stop conditions

  model/
    GameStateModel.ts       # Bet, balance (reads state from StateMachine)
    PlayerModel.ts          # Player data (balance, wins)
    SpinResultModel.ts      # Server response data

  view/
    Scene.ts                # View root, contains reels
    reels/
      ReelContainer.ts      # Manages all reels
      Reel.ts               # Single reel column
      SymbolView.ts         # Individual symbol display
      WinLineOverlay.ts     # Win line graphics
    ui/
      HUD.ts                # Player info & controls
      SpinButton.ts         # Spin button component
      AutoSpinPanel.ts      # Auto-spin config popup
      MultiplierOverlay.ts  # Multiplier display
      LoadingScreen.ts      # Initial loading UI

  services/
    SocketService.ts        # WebSocket communication

  assets/
    AssetLoader.ts          # Bundle-based asset loading
    AssetManifest.ts        # Asset bundle definitions

docs/
  ARCHITECTURE.md           # Detailed architecture guide
  ADDING-FEATURES.md        # How to add new features
```

## Architecture Overview

The framework uses **MVC + Event-Driven + State Machine + Feature Registry** patterns:

```
┌─────────────────────────────────────────────────────────┐
│                      main.ts                             │
│              (Composition Root - wiring only)            │
└───────────────────────────┬─────────────────────────────┘
                            │ creates & wires
    ┌───────────────────────┼───────────────────────┐
    ▼                       ▼                       ▼
┌────────────┐    ┌─────────────────┐    ┌──────────────┐
│ Controller │    │ FeatureRegistry │    │    Views     │
│────────────│    │─────────────────│    │──────────────│
│ GameController│  │ ExtraBetFeature │    │ Scene        │
│            │    │ AutoSpinFeature │    │ └─ ReelContainer│
│            │    │ (future: Jackpot)│   │ HUD          │
└────────────┘    └─────────────────┘    └──────────────┘
       │                   │                    │
       │          ┌────────┴────────┐           │
       │          ▼                 ▼           │
       │    ┌───────────┐    ┌───────────┐      │
       └───►│   Models  │    │StateMachine│◄────┘
            │───────────│    │(single src)│
            │ PlayerModel│    └───────────┘
            │ GameStateModel│
            └───────────┘
```

### Key Patterns

| Pattern | Where Used | Why |
|---------|------------|-----|
| Config-Driven | `GameDefinition` | Games defined by data, not code |
| Feature Registry | `FeatureRegistry` | Self-contained, extensible features |
| Single Source of Truth | `GameStateMachine` | No duplicate state |
| Constructor Injection | `GameServices` | Explicit dependencies, easy testing |
| Event-Driven | `EventBus` | Decoupled communication |
| Dirty-Checking | `HUD.update()` | Only re-render when values change |

## Creating a New Game

1. **Copy the example**: `src/games/fortune-gems.ts` -> `src/games/your-game.ts`

2. **Modify the `GameDefinition`**:
   ```typescript
   export const yourGameDef: GameDefinition = {
     name: "Your Game",
     gameType: "payline",
     reelCount: 5,           // Number of reels
     visibleRows: 3,         // Visible symbol rows
     symbolWidth: 120,
     symbolHeight: 100,
     reelSpacing: 10,

     // Define your symbols
     symbols: {
       wild: { id: "wild", assetKey: "wild", type: "special" },
       // ... more symbols
     },

     // Define reel strips
     reels: [
       { symbolPool: ["sym1", "sym2"], strip: [...] },
       // ... more reels
     ],

     // Define pay lines
     payLines: [
       [1, 1, 1, 1, 1],  // middle row
       // ... more lines
     ],

     // Define payouts
     paytable: {
       sym1: 100,
       // ...
     },
   };
   ```

3. **Update `main.ts`** to import your game definition

## Game Flow

```
IDLE ──spin()──> SPINNING ──result──> RESULT ──reset()──> IDLE
  │                                      │
  │                                      ├─ Show win animation
  │                                      └─ Update balance
  │
  └─ Player can: change bet, toggle extra bet, start auto-spin
```

## Key Files for Junior Devs

| File | What It Does |
|------|--------------|
| [fortune-gems.ts](src/games/fortune-gems.ts) | Example game config - copy this |
| [GameDefinition.ts](src/config/GameDefinition.ts) | Types for game configuration |
| [main.ts](src/main.ts) | How everything is wired together |
| [GameController.ts](src/controller/GameController.ts) | Main game logic |
| [Scene.ts](src/view/Scene.ts) | Main visual container |

## Documentation

- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** - Deep dive into system design
- **[docs/ADDING-FEATURES.md](docs/ADDING-FEATURES.md)** - How to extend the framework

## Backend Server

The game expects a backend at `http://localhost:3001`. Start with:

```bash
cd ../slot-be
npm run dev
```

## Current Features

- [x] Config-driven game definitions
- [x] State machine game flow (single source of truth)
- [x] Feature Registry for extensible features
- [x] WebSocket server integration
- [x] Reel spin animations
- [x] Win line highlighting
- [x] Client-side win evaluation (fallback)
- [x] Extra Bet feature (via FeatureRegistry)
- [x] Auto-spin with stop conditions (via FeatureRegistry)
- [x] Bundle-based asset loading

## Planned Features

- [ ] Audio system
- [ ] Responsive resizer
- [ ] Free spins bonus (add as Feature)
- [ ] Jackpot feature (add as Feature)
- [ ] Spine animation support

## Resources

- [PixiJS Documentation](https://pixijs.com/)
- [PixiJS Open Games](https://github.com/pixijs/open-games)
- [Socket.IO Client](https://socket.io/docs/v4/client-api/)
