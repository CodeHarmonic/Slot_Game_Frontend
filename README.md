# Slot Game Framework

A production-ready slot game framework built with PixiJS v7, TypeScript, and WebSocket integration.

## Tech Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| PixiJS | 7.4.3 | 2D WebGL rendering engine |
| pixi-spine | 4.0.0 | Spine animation support |
| TypeScript | 5.7.3 | Type-safe development |
| Vite | 6.2.0 | Fast build tool and dev server |
| Socket.IO Client | 4.8.3 | Real-time backend communication |

## Architecture

### Core Pattern: MVC + Event-Driven + State Machine

```
User Input → Controller → State Machine → Events → Timeline → Animation
     ↑                                                              ↓
     └──────────────────── View Updates ←───────────────────────────┘
```

### Key Components

| Component | Purpose |
|-----------|---------|
| **GameStateMachine** | Controls game state transitions (IDLE → SPINNING → RESULT) |
| **EventBus** | Decoupled event-driven communication |
| **TimelineManager** | Animation orchestration with GSAP-like API |
| **SocketService** | WebSocket backend integration |
| **AssetLoader** | Bundle-based asset management |
| **SpineView** | Spine animation wrapper |

## Project Structure

```
slot-archiv1/
├── src/
│   ├── core/                 # Core systems
│   │   ├── EventBus.ts
│   │   ├── GameStateMachine.ts
│   │   ├── TimelineManager.ts
│   │   └── timelines/
│   ├── controller/           # MVC Controller
│   │   └── GameController.ts
│   ├── model/                # Game state and data
│   │   └── GameStateModel.ts
│   ├── view/                 # PixiJS visual components
│   │   ├── Scene.ts
│   │   ├── animations/
│   │   │   └── SpineView.ts
│   │   ├── reels/
│   │   │   └── ReelView.ts
│   │   └── ui/
│   │       ├── SpinButton.ts
│   │       └── LoadingScreen.ts
│   ├── services/             # Backend communication
│   │   └── SocketService.ts
│   └── assets/               # Asset management
│       ├── AssetManifest.ts
│       └── AssetLoader.ts
├── public/
│   └── assets/               # Game assets
│       ├── ANIMATION/        # Spine animations
│       ├── FONTS/            # Font files
│       └── UI/               # UI textures
└── docs/
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Install Dependencies

```bash
npm install
```

### Run Development Server

```bash
npm run dev
```

Open http://localhost:8080 (or 8081 if 8080 is in use)

### Build for Production

```bash
npm run build
```

### Run Backend Server (Optional)

```bash
cd server && npm run dev
```

## Asset Management

Based on **PixiJS Open Games** patterns with bundle-based loading.

### Key Features

- **Bundle Organization** - Assets grouped by context (ui-buttons, ui-meters, spine-entry)
- **Progressive Loading** - Load critical assets first, lazy-load features
- **Spine Support** - Spine animations via pixi-spine
- **Memory Management** - Load/unload bundles as needed
- **Font Handling** - Web fonts and Bitmap fonts support

### Quick Example

```typescript
// Initialize and load assets
const assetLoader = new AssetLoader(defaultManifest);
await assetLoader.init();
await assetLoader.loadBundles(["ui-buttons-spin", "ui-meters"]);

// Use loaded assets
const texture = assetLoader.getAsset<Texture>("btn-spin-normal");
const sprite = new Sprite(texture);

// Background load additional assets
assetLoader.backgroundLoadBundle("ui-popups-bonus");
```

### Documentation

- [ASSET_MANAGEMENT.md](ASSET_MANAGEMENT.md) - Complete asset system guide
- [WEBSOCKET_INTEGRATION.md](WEBSOCKET_INTEGRATION.md) - Backend integration

## Creating New Games

Junior developers can create new slot games by:

1. **Add assets** to `public/assets/[game-name]/`
2. **Create manifest** in `src/assets/manifests/GameManifest.ts`
3. **Update main.ts** to use new manifest
4. **Customize** symbols, backgrounds, animations

### Example Theme Manifest

```typescript
export const pirateGameManifest: AssetManifest = {
  bundles: [
    {
      name: "game-core",
      assets: [
        { alias: "symbol-0", src: "pirate/symbols/treasure.png" },
        { alias: "btn-spin-normal", src: "pirate/ui/spin.png" },
      ],
    },
  ],
};
```

## Current Implementation Status

### Completed

- [x] MVC architecture with event-driven communication
- [x] State machine (IDLE, SPINNING, RESULT states)
- [x] WebSocket integration with Socket.IO
- [x] Bundle-based asset loading system
- [x] Spine animation support (pixi-spine)
- [x] Loading screen with progress
- [x] SpinButton with texture states
- [x] Background asset loading

### Remaining Work

- [ ] Symbol assets and spritesheet support
- [ ] Bitmap font implementation
- [ ] Audio system integration
- [ ] Retry logic for network failures
- [ ] Resolution variants (@2x/@3x)
- [ ] AssetPack production optimization

See [ASSET_MANAGEMENT.md#remaining-work-items](ASSET_MANAGEMENT.md#remaining-work-items) for details.

## Resources

- [PixiJS Documentation](https://pixijs.com/)
- [PixiJS Open Games](https://github.com/pixijs/open-games)
- [pixi-spine](https://github.com/pixijs/spine)
- [PixiJS AssetPack](https://pixijs.io/assetpack/)
- [Socket.IO Client](https://socket.io/docs/v4/client-api/)
