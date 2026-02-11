# Asset Pipeline

How to add images, Spine animations, and UI assets to the game.

## Table of Contents

1. [Folder Structure](#folder-structure)
2. [Adding Symbol Images](#adding-symbol-images)
3. [Adding Spine Animations](#adding-spine-animations)
4. [Adding UI Assets](#adding-ui-assets)
5. [Bundle Loading Strategy](#bundle-loading-strategy)
6. [Troubleshooting](#troubleshooting)

---

## Folder Structure

All assets live under `public/assets/`. Vite serves this as static files.

```
public/assets/
├── ANIMATION/          ← Spine animations (.json + .atlas + .webp)
│   ├── Entry/
│   ├── Symbol/
│   ├── UI_animations/
│   └── loading/
├── ART/
│   └── symbols/        ← Symbol textures (.png)
├── FONTS/              ← Font files (.ttf)
└── UI/                 ← UI assets (.png)
    ├── BET/
    ├── METERS/
    ├── PANELS/
    ├── POPUPS/
    ├── SPIN/
    └── TURBO SPIN/
```

**Important:** Folder names are **case-sensitive** in the browser. `ANIMATION/Symbol/` and `ANIMATION/symbol/` are different paths. Always match the exact folder casing.

---

## Adding Symbol Images

### Step 1: Place the Image

Drop your PNG into `public/assets/ART/symbols/`:

```
public/assets/ART/symbols/your_symbol.png
```

Recommended size: **120x100px** (matches `symbolWidth`/`symbolHeight` in game config).

### Step 2: Register in AssetManifest

Open `src/assets/AssetManifest.ts` and add to the `symbols` bundle:

```typescript
{
  name: "symbols",
  assets: [
    // ... existing symbols
    { alias: "your_symbol", src: "ART/symbols/your_symbol.png" },
  ],
},
```

The `alias` is the key you use everywhere in code. The `src` is relative to `public/assets/`.

### Step 3: Add to Game Definition

Open your game file (e.g., `src/games/fortune-gems.ts`):

```typescript
symbols: {
  // ... existing symbols
  your_symbol: {
    id: "your_symbol",
    assetKey: "your_symbol",  // Must match the alias in manifest
    type: "high",
    displayName: "Your Symbol",
  },
},
```

### Step 4: Add to Reel Strips

Add the symbol to the reel pools and strips where you want it to appear:

```typescript
reels: [
  {
    symbolPool: ["gem_blue", "gem_red", "your_symbol", ...],
    strip: ["your_symbol", "gem_blue", "gem_red", ...],
  },
  // ...
],
```

### Step 5: Add to Paytable

```typescript
paytable: {
  // ... existing payouts
  your_symbol: 20,  // 20x bet for 3-of-a-kind
},
```

That's it. The `SymbolView` automatically loads the texture by the `assetKey` alias.

---

## Adding Spine Animations

Spine animations require 3 files from the Spine export: `.json` (skeleton data), `.atlas` (texture atlas), `.webp` or `.png` (spritesheet).

### Step 1: Place Files

Create a folder and place all 3 files together:

```
public/assets/ANIMATION/YourAnim/
├── your_anim.json
├── your_anim.atlas
└── your_anim.webp
```

**All 3 files must be in the same folder.** The `.json` references the `.atlas`, which references the `.webp`.

### Step 2: Register in AssetManifest

Add a new bundle (or add to an existing one):

```typescript
{
  name: "spine-your-anim",
  assets: [
    { alias: "spine-your-anim", src: "ANIMATION/YourAnim/your_anim.json" },
  ],
},
```

Only register the `.json` file. pixi-spine automatically discovers and loads the `.atlas` and `.webp` from the same directory.

### Step 3: Add to Game Config Bundles

Choose when to load:

```typescript
// Load on startup (blocks game until loaded)
coreBundles: ["symbols", ..., "spine-your-anim"],

// Load in background after game starts
backgroundBundles: ["spine-your-anim"],
```

### Step 4: Use in Code

```typescript
import { Spine } from "pixi-spine";

// pixi-spine caches as { spineData, spineAtlas }
const resource = assetLoader.getAsset<{ spineData: any }>("spine-your-anim");
const spine = new Spine(resource.spineData);

// Play an animation
spine.state.setAnimation(0, "animation_name", true);  // track, name, loop
spine.autoUpdate = true;

// Add to a container
someContainer.addChild(spine);
```

### Finding Animation Names

Open the `.json` file and search for `"animations"` near the bottom. The keys are the animation names:

```json
"animations": {
  "symbol_match_glow_loop/symbol_match_glow_red": { ... },
  "wild/wild_match": { ... }
}
```

---

## Adding UI Assets

### Step 1: Place in the Correct UI Subfolder

```
public/assets/UI/YOUR_CATEGORY/your_asset.png
```

### Step 2: Register in Manifest

Add to an existing UI bundle or create a new one:

```typescript
// New bundle
{
  name: "ui-your-category",
  assets: [
    { alias: "your-asset-name", src: "UI/YOUR_CATEGORY/your_asset.png" },
  ],
},
```

### Step 3: Use in Code

```typescript
import { Sprite, Texture } from "pixi.js";

const texture = assetLoader.getAsset<Texture>("your-asset-name");
const sprite = new Sprite(texture);
```

---

## Bundle Loading Strategy

Bundles control **when** assets are loaded:

| Strategy | Where to Add | When It Loads | Use For |
|----------|-------------|---------------|---------|
| `coreBundles` | Game config | Before game starts, shows loading screen | Symbols, spin button, HUD |
| `backgroundBundles` | Game config | 3 seconds after game starts, no blocking | Settings panel, popups |
| `backgroundLoadBundle()` | Manual call | Whenever you call it | On-demand features |

### Loading Order

```
1. coreBundles load sequentially → loading screen shows progress
2. Game starts
3. 3 seconds later → backgroundBundles load silently
4. Manual loads → whenever triggered
```

### Creating a New Bundle

1. Add the bundle object to `AssetManifest.ts`:
```typescript
{
  name: "your-bundle-name",
  assets: [
    { alias: "asset-1", src: "PATH/TO/asset1.png" },
    { alias: "asset-2", src: "PATH/TO/asset2.png" },
  ],
},
```

2. Reference it in your game config or load manually:
```typescript
// In game config
coreBundles: [..., "your-bundle-name"],

// Or load manually
assetLoader.backgroundLoadBundle("your-bundle-name");
```

---

## Troubleshooting

### Symbol Shows as Colored Rectangle

The `SymbolView` shows a colored placeholder when the texture isn't found.

**Causes:**
- Asset alias in manifest doesn't match `assetKey` in game config
- Bundle isn't listed in `coreBundles`
- File path is wrong (check casing)

**Fix:** Check browser console for `[ASSETS] Asset 'xxx' not found in cache` warnings.

### Spine Animation Not Playing

**Causes:**
- Path casing mismatch (e.g., `symbol` vs `Symbol` in folder name)
- Bundle not loaded yet (add to `coreBundles` or await `loadBundle`)
- Wrong data access — pixi-spine caches `{ spineData, spineAtlas }`, not raw skeleton data
- Animation name typo — check the `.json` file's `"animations"` section

**Fix:** Add a log to verify the asset loaded:
```typescript
const resource = assetLoader.getAsset("spine-symbol");
console.log("Spine resource:", resource);  // Should show { spineData: ..., spineAtlas: ... }
```

### Asset Loading Fails Silently

**Causes:**
- File doesn't exist at the path
- File extension mismatch (registered as `.png` but file is `.jpg`)

**Fix:** Check browser Network tab (F12 → Network) for 404 errors on asset requests.

### Fonts Not Rendering

Fonts need time to load before they can be used in PixiJS `Text` objects. If text appears in the default font, the font bundle may not be loaded yet.

**Fix:** Ensure the font bundle is in `coreBundles` so it loads before the game starts.
