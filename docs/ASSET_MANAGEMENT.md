# Asset Management

Deep dive into how the framework loads, caches, and serves game assets.

## Table of Contents

1. [Overview](#overview)
2. [Key Files](#key-files)
3. [AssetManifest](#assetmanifest)
4. [AssetLoader](#assetloader)
5. [Bundle Loading Lifecycle](#bundle-loading-lifecycle)
6. [How Assets Are Consumed](#how-assets-are-consumed)
7. [Game Definition Integration](#game-definition-integration)
8. [Spine Animation Loading](#spine-animation-loading)
9. [Memory Management](#memory-management)
10. [Adding a New Bundle](#adding-a-new-bundle)
11. [Troubleshooting](#troubleshooting)

---

## Overview

The asset system wraps the **PixiJS v7 Assets API** with a bundle-based loading strategy. Assets are organized into named bundles, each bundle loads as a group, and the game definition controls which bundles load when.

```
AssetManifest (declares bundles)
    ↓
AssetLoader.init() (registers all assets with PixiJS)
    ↓
AssetLoader.loadBundles(coreBundles) (loads essential assets, shows progress)
    ↓
Game starts
    ↓
AssetLoader.backgroundLoadBundle() (loads non-essential assets silently)
```

---

## Key Files

| File | Role |
|------|------|
| `src/assets/AssetManifest.ts` | Declares all bundles and asset paths |
| `src/assets/AssetLoader.ts` | Wraps PixiJS Assets API, manages bundle lifecycle |
| `src/config/GameDefinition.ts` | `coreBundles` and `backgroundBundles` fields |
| `src/games/fortune-gems.ts` | Example game that references specific bundles |
| `src/main.ts` | Orchestrates loading sequence |

---

## AssetManifest

The manifest is a flat list of bundles. Each bundle has a name and an array of assets.

### Types

```typescript
interface AssetManifest {
  bundles: AssetBundle[];
}

interface AssetBundle {
  name: string;        // Unique bundle identifier
  assets: AssetEntry[];
}

interface AssetEntry {
  alias: string;       // Key used to retrieve the asset in code
  src: string;         // Path relative to public/assets/
}
```

### Conventions

- **alias** is the key you use everywhere in code (`getAsset("gem_red")`)
- **src** is relative to `public/assets/` (the AssetLoader prepends `/assets/`)
- Bundle names use kebab-case: `ui-buttons-spin`, `symbols-multipliers`
- Asset aliases use kebab-case for UI (`btn-spin-normal`) and snake_case for symbols (`gem_red`)

### Current Bundles

| Bundle | Contents | Typical Load Strategy |
|--------|----------|-----------------------|
| `ui-buttons-spin` | Spin/stop button textures | coreBundles |
| `ui-buttons-bet` | Bet +/- buttons, counter | coreBundles |
| `ui-buttons-turbo` | Turbo spin toggle textures | coreBundles |
| `ui-meters` | Balance, bet, win meter textures | coreBundles |
| `symbols` | Reel symbol textures (gems, cards, wild) | coreBundles |
| `symbols-multipliers` | Multiplier flower textures | coreBundles |
| `fonts` | Gentium Book Plus font family | coreBundles |
| `spine-symbol` | Spine win glow animations | coreBundles |
| `spine-entry` | Entry/intro animation | backgroundBundles |
| `spine-ui` | UI animations | backgroundBundles |
| `spine-loading` | Loading screen animation | backgroundBundles |
| `ui-panels-settings` | Settings panel assets | backgroundBundles |
| `ui-panels-info` | Info/how-to-play panel | backgroundBundles |
| `ui-popups-*` | Various popup assets | backgroundBundles |

---

## AssetLoader

The `AssetLoader` class wraps PixiJS `Assets` with bundle awareness.

### Constructor

```typescript
const assetLoader = new AssetLoader(manifest, basePath?);
// basePath defaults to "/assets/" — maps to public/assets/ via Vite
```

### API

| Method | Description |
|--------|-------------|
| `init()` | Registers all assets from the manifest with `Assets.add()`. Must be called first. |
| `loadBundle(name, onProgress?)` | Loads all assets in a bundle sequentially. Calls `onProgress(0..1)`. |
| `loadBundles(names[], onProgress?)` | Loads multiple bundles sequentially with combined progress. |
| `backgroundLoadBundle(name)` | Fire-and-forget load. No progress callback. Logs success/failure. |
| `unloadBundle(name)` | Unloads all assets in a bundle from PixiJS cache. Frees memory. |
| `getAsset<T>(alias)` | Retrieves a loaded asset from the PixiJS cache. Warns if not found. |
| `isBundleLoaded(name)` | Returns `true` if the bundle has been loaded. |
| `getLoadedBundles()` | Returns list of all loaded bundle names. |

### How `init()` Works

```typescript
// For each bundle, for each asset:
Assets.add({ alias: "gem_red", src: "/assets/ART/symbols/red_tile_with_gem.png" });
```

This **registers** assets but does **not** load them. Loading happens when `loadBundle()` is called.

### How `getAsset()` Works

```typescript
// Reads directly from PixiJS cache
const texture = assetLoader.getAsset<Texture>("gem_red");
// Returns the cached object, or undefined + console warning
```

The return type depends on what was loaded:
- `.png` / `.jpg` → `Texture`
- `.ttf` → Font data
- `.json` (Spine) → `{ spineData: ISkeletonData, spineAtlas: TextureAtlas }`

---

## Bundle Loading Lifecycle

### Startup Sequence (in main.ts)

```typescript
// 1. Create loader with game manifest
const assetLoader = new AssetLoader(fortuneGemsDef.manifest);

// 2. Register all assets
await assetLoader.init();

// 3. Load essential bundles (blocks game, shows loading screen)
await assetLoader.loadBundles(fortuneGemsDef.coreBundles, (progress) => {
  loadingScreen.updateProgress(progress);  // 0.0 → 1.0
});

// 4. Game starts here...

// 5. Background load non-essential bundles (3s delay, non-blocking)
setTimeout(() => {
  fortuneGemsDef.backgroundBundles?.forEach((bundle) => {
    assetLoader.backgroundLoadBundle(bundle);
  });
}, 3000);
```

### Progress Calculation

When loading multiple bundles, progress is combined:

```
overallProgress = (bundleIndex + bundleProgress) / totalBundles
```

For 3 bundles, progress flows: 0.0 → 0.33 → 0.66 → 1.0

---

## How Assets Are Consumed

### Symbol Textures (SymbolView)

```typescript
// SymbolView.setSymbol() uses the symbolId directly as the alias
const texture = this.assetLoader.getAsset<Texture>(symbolId);
// symbolId = "gem_red" → looks up alias "gem_red" → gets the Texture
```

The connection: `GameDefinition.symbols.gem_red.assetKey` = `"gem_red"` = alias in manifest.

### UI Textures (HUD, SpinButton)

```typescript
const texture = assetLoader.getAsset<Texture>("btn-spin-normal");
const sprite = new Sprite(texture);
```

### Spine Animations (SymbolAnimator)

```typescript
// pixi-spine wraps the data — NOT raw ISkeletonData
const resource = assetLoader.getAsset<{ spineData: ISkeletonData }>("spine-symbol");
const spine = new Spine(resource.spineData);
```

---

## Game Definition Integration

Each game definition specifies which bundles to load and when:

```typescript
export const fortuneGemsDef: GameDefinition = {
  // ...

  // Loaded before game starts (blocks, shows loading screen)
  coreBundles: [
    "ui-buttons-spin", "ui-buttons-bet", "ui-buttons-turbo",
    "ui-meters", "symbols", "symbols-multipliers", "fonts",
    "spine-symbol",
  ],

  // Loaded 3s after game starts (non-blocking, silent)
  backgroundBundles: [
    "spine-entry", "spine-ui", "spine-loading",
    "ui-panels-settings", "ui-panels-info",
    "ui-popups-autospin", "ui-popups-bonus",
    "ui-popups-errors", "ui-popups-loading",
    "ui-popups-coins", "ui-popups-extrabets", "ui-popups-lobby",
  ],

  // The manifest itself
  manifest: defaultManifest,
};
```

Different games can reference different manifests or different bundle subsets.

---

## Spine Animation Loading

Spine animations need special handling because pixi-spine hooks into the PixiJS Assets loader.

### What to Register

Only register the `.json` file. pixi-spine auto-discovers `.atlas` and `.webp` from the same directory.

```typescript
{
  name: "spine-symbol",
  assets: [
    { alias: "spine-symbol", src: "ANIMATION/Symbol/symbol.json" },
    // Do NOT register .atlas or .webp — pixi-spine loads them automatically
  ],
}
```

### Cache Format

After loading, `Assets.cache.get("spine-symbol")` returns:

```typescript
{
  spineData: ISkeletonData,  // Skeleton definition
  spineAtlas: TextureAtlas,  // Atlas with textures
}
```

**Not** raw `ISkeletonData`. Always access `.spineData`:

```typescript
// CORRECT
const resource = assetLoader.getAsset<{ spineData: ISkeletonData }>("spine-symbol");
const spine = new Spine(resource.spineData);

// WRONG — will throw "skeleton data is undefined"
const data = assetLoader.getAsset<ISkeletonData>("spine-symbol");
const spine = new Spine(data);  // Error!
```

### Requirement

The `import "pixi-spine"` side-effect import at the top of `AssetLoader.ts` is required. It registers the Spine loader plugin with PixiJS Assets. Without it, `.json` Spine files won't parse correctly.

---

## Memory Management

### Unloading Bundles

```typescript
await assetLoader.unloadBundle("ui-popups-bonus");
// Removes all assets in that bundle from PixiJS cache
// Any Sprites still referencing those textures will show as blank
```

### When to Unload

- Unload popup/panel bundles after the popup is closed (if memory is a concern)
- Never unload `symbols` or `ui-meters` — they're always visible
- The `loadedBundles` set tracks what's loaded to prevent double-loading

### Prevent Double Loading

```typescript
// AssetLoader checks internally:
if (this.loadedBundles.has(bundleName)) return;  // Skip if already loaded
```

---

## Adding a New Bundle

### 1. Add to AssetManifest

```typescript
// In src/assets/AssetManifest.ts
{
  name: "your-bundle",
  assets: [
    { alias: "your-asset", src: "PATH/TO/your_asset.png" },
  ],
},
```

### 2. Reference in Game Definition

```typescript
// Load on startup
coreBundles: [..., "your-bundle"],

// OR load in background
backgroundBundles: [..., "your-bundle"],
```

### 3. Use in Code

```typescript
const texture = assetLoader.getAsset<Texture>("your-asset");
```

See [ASSET-PIPELINE.md](ASSET-PIPELINE.md) for step-by-step guides on adding symbols, Spine animations, and UI assets.

---

## Troubleshooting

### "Asset 'xxx' not found in cache"

The bundle containing that asset hasn't been loaded yet.

**Fix:** Add the bundle to `coreBundles` in your game definition, or await `loadBundle()` before accessing it.

### Assets Load but Show as Blank/White

The `src` path in the manifest doesn't match the actual file location.

**Fix:** Check `public/assets/` folder structure. Paths are **case-sensitive** in the browser (`ART/symbols/` vs `ART/Symbols/`).

### Spine Animation Throws on Construction

You're passing the raw cache result instead of `.spineData`.

**Fix:** `const spine = new Spine(resource.spineData)` — not `new Spine(resource)`.

### Loading Screen Stuck

A bundle in `coreBundles` failed to load (404, wrong path).

**Fix:** Open browser DevTools Network tab (F12) and look for failed requests. Check the console for `[ASSETS] Failed to load bundle` errors.

### Background Bundles Not Loading

The 3-second delay in `main.ts` hasn't fired yet, or `backgroundBundles` isn't set in the game definition.

**Fix:** Check that your game config has `backgroundBundles: ["your-bundle"]` and that `setTimeout` in `main.ts` is running.
