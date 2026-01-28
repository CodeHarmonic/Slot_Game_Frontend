# Asset Management System

Complete guide for the PixiJS v7 slot game asset management system.

---

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Folder Structure](#folder-structure)
4. [Bundle Strategy](#bundle-strategy)
5. [Current Implementation](#current-implementation)
6. [How to Use](#how-to-use)
7. [Spine Animation Support](#spine-animation-support)
8. [Font Handling](#font-handling)
9. [Creating Game Themes](#creating-game-themes)
10. [Loading Flow Diagram](#loading-flow-diagram)
11. [Best Practices](#best-practices)
12. [Remaining Work Items](#remaining-work-items)
13. [Troubleshooting](#troubleshooting)
14. [Resources](#resources)

---

## Overview

This framework uses **PixiJS v7 Assets API** for asset loading and management, following patterns from [PixiJS Open Games](https://github.com/pixijs/open-games).

Assets are organized into **bundles** (groups of related assets) and loaded based on game context to optimize memory and load times.

### Key Features

- Bundle-based lazy loading
- Progress tracking with callbacks
- Background loading for non-critical assets
- Memory management (unload API)
- Spine animation support via `pixi-spine`
- Fallback graphics when assets missing

---

## Architecture

### Key Components

| File | Purpose |
|------|---------|
| [src/assets/AssetManifest.ts](src/assets/AssetManifest.ts) | Defines all game assets organized by bundles |
| [src/assets/AssetLoader.ts](src/assets/AssetLoader.ts) | Wrapper around PixiJS Assets API |
| [src/view/ui/LoadingScreen.ts](src/view/ui/LoadingScreen.ts) | Visual feedback during loading |
| [src/view/animations/SpineView.ts](src/view/animations/SpineView.ts) | Spine animation wrapper |

### AssetLoader API

```typescript
class AssetLoader {
  init(): Promise<void>                    // Initialize with manifest
  loadBundle(name, onProgress?): Promise   // Load single bundle
  loadBundles(names, onProgress?): Promise // Load multiple bundles
  unloadBundle(name): Promise<void>        // Free memory
  getAsset<T>(alias): T                    // Get loaded asset
  isBundleLoaded(name): boolean            // Check if loaded
  backgroundLoadBundle(name): void         // Non-blocking preload
}
```

---

## Folder Structure

```
slot-archiv1/
├── public/
│   └── assets/                    # All game assets
│       ├── ANIMATION/             # Spine animations
│       │   ├── Entry/
│       │   │   ├── entry.json
│       │   │   ├── entry.atlas
│       │   │   └── entry.webp
│       │   ├── UI_animations/
│       │   └── loading/
│       ├── FONTS/                 # Font files
│       │   └── gentium_book_plus/
│       └── UI/                    # UI assets
│           ├── BET/
│           ├── SPIN/
│           ├── TURBO SPIN/
│           ├── METERS/
│           ├── PANELS/
│           └── POPUPS/
└── src/
    └── assets/
        ├── AssetManifest.ts       # Asset definitions
        └── AssetLoader.ts         # Loading logic
```

---

## Bundle Strategy

Assets are organized into bundles based on when they're needed:

### Load Priority

| Bundle | When Loaded | Contents | Purpose |
|--------|-------------|----------|---------|
| `ui-buttons-spin` | Immediately | Spin button textures | Essential gameplay |
| `ui-meters` | Immediately | Balance, bet, win meters | Essential UI |
| `spine-entry` | Immediately | Entry animation | Game intro |
| `ui-panels-*` | Background | Settings, info panels | Lazy load |
| `ui-popups-*` | Background | Bonus, errors, etc. | Lazy load |
| `spine-*` | On demand | Other animations | Feature-specific |

### Current Core Bundles

```typescript
const coreBundles = ["ui-buttons-spin", "ui-meters", "spine-entry"];
```

---

## Current Implementation

### main.ts Integration

```typescript
import { AssetLoader } from "./assets/AssetLoader";
import { defaultManifest } from "./assets/AssetManifest";
import { LoadingScreen } from "./view/ui/LoadingScreen";

// Create and show loading screen
const loadingScreen = new LoadingScreen();
app.stage.addChild(loadingScreen);

// Initialize asset loader
const assetLoader = new AssetLoader(defaultManifest);
await assetLoader.init();

// Load core bundles with progress
await assetLoader.loadBundles(coreBundles, (progress) => {
  loadingScreen.updateProgress(progress);
});

// Remove loading screen
app.stage.removeChild(loadingScreen);

// Pass assetLoader to Scene
const scene = new Scene(onSpinClick, assetLoader);

// Load Spine animation
await scene.loadEntryAnimation();

// Background load additional bundles
setTimeout(() => {
  assetLoader.backgroundLoadBundle("ui-panels-settings");
  assetLoader.backgroundLoadBundle("ui-popups-bonus");
}, 3000);
```

### Component Usage

```typescript
// SpinButton.ts
const buttonTexture = assetLoader.getAsset<Texture>("btn-spin-normal");
if (buttonTexture) {
  this.button = new Sprite(buttonTexture);
} else {
  // Fallback to Graphics
}

// ReelView.ts
const symbolTexture = assetLoader.getAsset<Texture>(`symbol-${id}`);
```

---

## Spine Animation Support

### Setup

Spine animations are supported via `pixi-spine@^4.0.0`:

```typescript
// AssetLoader.ts imports pixi-spine to register loader
import "pixi-spine";
```

### SpineView Component

```typescript
import { SpineView } from "./view/animations/SpineView";

// Create spine view
const spineView = new SpineView(assetLoader);

// Load spine data
await spineView.loadSpine("spine-entry");

// Play animation
const animations = spineView.getAnimationNames();
spineView.play(animations[0], true); // loop

// Other methods
spineView.queue("animation2", false, 0.5);
spineView.stop();
spineView.setSpeed(1.5);
```

### Spine File Structure

Each Spine animation requires:
- `.json` - Skeleton data (referenced in manifest)
- `.atlas` - Texture atlas
- `.webp/.png` - Texture image

---

## Font Handling

Fonts in canvas/PixiJS require special handling. There are two main approaches:

### Option 1: Web Fonts (CSS @font-face)

**Approach:** Load fonts via CSS/FontFace API, wait for them to be ready, then use in PixiJS Text.

```typescript
// Load font before creating Text objects
async function loadWebFont(family: string, url: string): Promise<void> {
  const fontFace = new FontFace(family, `url(${url})`);
  await fontFace.load();
  document.fonts.add(fontFace);
  console.log(`Font '${family}' loaded`);
}

// Usage
await loadWebFont('GentiumBookPlus', '/assets/FONTS/gentium_book_plus/GentiumBookPlus-Regular.ttf');

// Now safe to use in PixiJS
const text = new Text("SPIN", {
  fontFamily: 'GentiumBookPlus',
  fontSize: 24
});
```

**Pros:**
- Standard web approach
- Crisp text rendering
- Supports all unicode characters
- Dynamic text content

**Cons:**
- Async loading required
- Browser rendering differences
- May look different across devices

---

### Option 2: Bitmap Fonts (Recommended for Games)

**Approach:** Pre-render font as texture atlas, use `BitmapText` in PixiJS.

```typescript
import { BitmapText, Assets } from "pixi.js";

// Load bitmap font (.fnt + texture)
await Assets.load('/assets/fonts/game-font.fnt');

// Use BitmapText (not Text)
const winAmount = new BitmapText("1,000,000", {
  fontName: 'game-font',
  fontSize: 48
});
```

**Pros:**
- Pixel-perfect rendering
- Consistent across all devices
- Fast rendering performance
- Effects baked in (outlines, shadows, gradients)

**Cons:**
- Fixed character set (must include all needed characters)
- Fixed sizes (scaling can blur)
- Requires tool to generate

---

### Recommendation for Slot Games

| Use Case | Approach | Reason |
|----------|----------|--------|
| Win amounts | **Bitmap Font** | Must look identical everywhere |
| Balance/bet meters | **Bitmap Font** | Critical player-facing numbers |
| Large decorative text | **Bitmap Font** | Effects baked in |
| Paytable/info text | **Web Font** | Readable body text, dynamic |
| Debug/dev text | **Web Font** | Doesn't need to be perfect |

Most professional slot games use **Bitmap Fonts** for all player-facing numbers and important text because consistency across devices is critical for gambling UI.

---

### Bitmap Font Generation Tools

| Tool | Platform | Notes |
|------|----------|-------|
| [Littera](http://kvazars.com/littera/) | Web (Free) | Easy to use, exports .fnt |
| [BMFont](https://www.angelcode.com/products/bmfont/) | Windows | Industry standard |
| [Hiero](https://libgdx.com/wiki/tools/hiero) | Java (Cross-platform) | Part of LibGDX |
| [Shoebox](https://renderhjs.net/shoebox/) | Adobe AIR | Good for spritesheets too |

---

### Current Font Assets

Available in `public/assets/FONTS/gentium_book_plus/`:
- GentiumBookPlus-Regular.ttf
- GentiumBookPlus-Bold.ttf
- GentiumBookPlus-Italic.ttf
- GentiumBookPlus-BoldItalic.ttf

These are TTF web fonts - use with FontFace API or convert to Bitmap Fonts for production.

---

## Creating Game Themes

Junior developers can create new games by:

### 1. Create Game Manifest

```typescript
// src/assets/manifests/PirateGameManifest.ts
import type { AssetManifest } from "../AssetManifest";

export const pirateGameManifest: AssetManifest = {
  bundles: [
    {
      name: "game-core",
      assets: [
        { alias: "symbol-0", src: "pirate/symbols/treasure.png" },
        { alias: "symbol-1", src: "pirate/symbols/skull.png" },
        { alias: "btn-spin-normal", src: "pirate/ui/spin.png" },
      ],
    },
    {
      name: "game-sounds",
      assets: [
        { alias: "bg-music", src: "pirate/sounds/shanty.mp3" },
      ],
    },
  ],
};
```

### 2. Add Assets

```
public/assets/pirate/
├── symbols/
│   ├── treasure.png
│   └── skull.png
├── ui/
│   └── spin.png
└── sounds/
    └── shanty.mp3
```

### 3. Use in main.ts

```typescript
import { pirateGameManifest } from "./assets/manifests/PirateGameManifest";
const assetLoader = new AssetLoader(pirateGameManifest);
```

---

## Loading Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                     APPLICATION STARTUP                          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
                   ┌──────────────────┐
                   │  Create PixiJS   │
                   │  Application     │
                   └────────┬─────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                   ASSET LOADING PHASE                            │
├─────────────────────────────────────────────────────────────────┤
│  1. Show LoadingScreen (0%)                                     │
│  2. AssetLoader.init() - Register all assets                    │
│  3. loadBundles() with progress callback                        │
│  4. Remove LoadingScreen                                        │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   GAME INITIALIZATION                            │
├─────────────────────────────────────────────────────────────────┤
│  1. Create Core Systems (EventBus, StateMachine, etc.)          │
│  2. Create Services (SocketService)                             │
│  3. Create Controller (GameController)                          │
│  4. Create Scene with AssetLoader                               │
│  5. Load Spine Animations                                       │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    GAMEPLAY READY                                │
├─────────────────────────────────────────────────────────────────┤
│  Background: Load additional bundles (panels, popups)           │
└─────────────────────────────────────────────────────────────────┘
```

### Memory Management

```
Game Start:
  └─> Load: ui-buttons-spin, ui-meters, spine-entry
      Memory: ~3-5MB

Playing:
  └─> Background Load: panels, popups
      Memory: ~5-8MB

Bonus Triggered:
  └─> Bonus assets pre-loaded
      No loading delay!

Exit Game:
  └─> Unload all bundles
      await assetLoader.unloadBundle("ui-buttons-spin")
```

---

## Best Practices

### DO

- Organize by bundles - Load only what's needed
- Use aliases - Reference assets by meaningful names
- Track progress - Show loading feedback to users
- Lazy-load - Load bonus/feature assets only when needed
- Unload unused - Free memory when done
- Use fallbacks - Handle missing assets gracefully

### DON'T

- Load everything upfront - Wastes memory
- Hardcode file paths - Use aliases from manifest
- Block the main thread - Use async/await
- Forget to initialize - Call `init()` before loading

---

## Remaining Work Items

### 1. Symbol Assets & Spritesheet Support

**Status:** Not implemented

```typescript
// Current: ReelView looks for symbol-0, symbol-1, etc.
// These assets don't exist in manifest

// TODO: Add symbol textures to AssetManifest
{
  name: "symbols",
  assets: [
    { alias: "symbol-0", src: "SYMBOLS/symbol_0.png" },
    { alias: "symbol-1", src: "SYMBOLS/symbol_1.png" },
    // ... symbol-9
  ],
}

// TODO: Implement spritesheet/texture atlas loading
// Better performance with fewer HTTP requests
```

### 2. Font Loading

**Status:** Not implemented

```typescript
// Current: Fonts in manifest but not properly loaded for Text
// TTF files need CSS @font-face or FontFaceObserver

// TODO: Implement proper web font loading
async loadFonts(): Promise<void> {
  const fontFace = new FontFace(
    'GentiumBookPlus',
    'url(/assets/FONTS/gentium_book_plus/GentiumBookPlus-Regular.ttf)'
  );
  await fontFace.load();
  document.fonts.add(fontFace);
}
```

### 3. Retry Logic for Network Failures

**Status:** Not implemented

```typescript
// TODO: Add to AssetLoader
async loadBundleWithRetry(
  bundleName: string,
  maxRetries = 3,
  onProgress?: (progress: number) => void
): Promise<void> {
  let attempts = 0;
  while (attempts < maxRetries) {
    try {
      await this.loadBundle(bundleName, onProgress);
      return;
    } catch (error) {
      attempts++;
      if (attempts >= maxRetries) throw error;
      // Exponential backoff
      await new Promise(r => setTimeout(r, 1000 * Math.pow(2, attempts)));
    }
  }
}
```

### 4. Resolution Variants (Retina Support)

**Status:** Not implemented

```typescript
// TODO: Support @2x and @3x asset variants

interface AssetEntry {
  alias: string;
  src: string;
  src2x?: string;  // Optional 2x variant
  src3x?: string;  // Optional 3x variant
}

// Auto-select based on devicePixelRatio
const resolution = window.devicePixelRatio >= 2 ? '2x' : '1x';
```

### 5. Asset Validation

**Status:** Not implemented

```typescript
// TODO: Add manifest validation
async validateManifest(): Promise<ValidationResult> {
  const missing: string[] = [];

  for (const bundle of this.manifest.bundles) {
    for (const asset of bundle.assets) {
      const exists = await this.checkAssetExists(asset.src);
      if (!exists) missing.push(asset.alias);
    }
  }

  return { valid: missing.length === 0, missing };
}
```

### 6. Audio System Integration

**Status:** Not implemented

```typescript
// TODO: Create AudioManager that uses AssetLoader
class AudioManager {
  private assetLoader: AssetLoader;

  playSound(alias: string): void {
    const audio = this.assetLoader.getAsset<HTMLAudioElement>(alias);
    audio?.play();
  }

  playMusic(alias: string, loop = true): void {
    // Background music with loop
  }
}
```

### 7. AssetPack Integration (Production)

**Status:** Not implemented

```bash
npm install --save-dev @pixi/assetpack
```

```javascript
// .assetpack.js
export default {
  entry: './raw-assets',
  output: './public/assets',
  pipes: [
    // Auto-generate sprite sheets
    // Create webp versions
    // Compress images
    // Generate manifest
  ],
};
```

---

## Troubleshooting

### Assets not loading?

- Check browser console for 404 errors
- Verify file paths in manifest match actual files
- Ensure `assetLoader.init()` was called before loading

### Progress callback not working?

- Progress only works with `loadBundle()` or `loadBundles()`
- Individual `Assets.load()` calls don't support progress

### Asset not found in cache?

- Make sure the bundle containing the asset is loaded
- Check the alias matches exactly (case-sensitive)
- Use `assetLoader.isBundleLoaded()` to verify

### Spine animation not playing?

- Verify `.json`, `.atlas`, and texture files are in same folder
- Check manifest references the `.json` file
- Ensure `pixi-spine` is imported in AssetLoader

### Memory issues?

- Unload unused bundles with `unloadBundle()`
- Use background loading for non-critical assets
- Consider using AssetPack for optimized sprite sheets

---

## Resources

- [PixiJS Assets Guide](https://pixijs.com/8.x/guides/components/assets)
- [PixiJS Open Games](https://github.com/pixijs/open-games)
- [pixi-spine Documentation](https://github.com/pixijs/spine)
- [PixiJS AssetPack](https://pixijs.io/assetpack/)
- [Web Font Loading](https://developer.mozilla.org/en-US/docs/Web/API/FontFace)

---

## Current Bundle Reference

### Available Bundles in Manifest

| Bundle Name | Assets | Status |
|-------------|--------|--------|
| `ui-buttons-spin` | Spin button states | Loaded |
| `ui-buttons-bet` | Bet controls | Available |
| `ui-buttons-turbo` | Turbo mode buttons | Available |
| `ui-meters` | Balance, bet, win | Loaded |
| `fonts` | GentiumBookPlus family | Available |
| `spine-entry` | Entry animation | Loaded |
| `spine-ui` | UI animations | Available |
| `spine-loading` | Loading animation | Available |
| `ui-panels-settings` | Settings panel | Background |
| `ui-panels-info` | Info panel | Available |
| `ui-popups-autospin` | Auto spin popup | Available |
| `ui-popups-bonus` | Bonus popup | Background |
| `ui-popups-errors` | Error dialogs | Background |
| `ui-popups-loading` | Loading states | Available |
| `ui-popups-coins` | Coin animations | Available |
| `ui-popups-extrabets` | Extra bets UI | Available |
| `ui-popups-lobby` | Lobby UI | Available |
