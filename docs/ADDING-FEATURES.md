# Adding New Features

This guide shows how to extend the slot game framework with new features.

## Table of Contents

1. [Quick Reference](#quick-reference)
2. [Creating a New Game](#creating-a-new-game)
3. [Adding a New Symbol Type](#adding-a-new-symbol-type)
4. [Adding a New Feature (Example: Jackpot)](#adding-a-new-feature-example-jackpot)
5. [Adding UI Components](#adding-ui-components)
6. [Common Patterns](#common-patterns)
7. [Debug Tools (Development Only)](#debug-tools-development-only)

---

## Quick Reference

| Task | Files to Create/Modify |
|------|------------------------|
| New game | `src/games/your-game.ts`, `main.ts` |
| New symbol type | `GameDefinition` types, game config |
| New feature | `src/features/YourFeature.ts` (implements `BaseFeature`), register in `main.ts` |
| New UI element | `src/view/ui/YourComponent.ts`, `HUD.ts` |
| New event | `types.ts`, emit/listen locations |

### Feature Registry Pattern (Recommended)

For new game features (Jackpot, Free Spins, Bonus), use the Feature Registry:

```typescript
// 1. Create feature class implementing BaseFeature
class JackpotFeature implements BaseFeature {
  readonly id = "jackpot";
  readonly name = "Jackpot";
  // ... implement interface
}

// 2. Register in main.ts
if (gameDef.jackpot) {
  featureRegistry.register(new JackpotFeature(gameDef.jackpot));
}

// 3. Feature is automatically initialized and wired
```

See existing features for examples:
- `src/features/ExtraBetFeature.ts`
- `src/features/AutoSpinFeature.ts`

---

## Creating a New Game

### Step 1: Copy the Template

```bash
cp src/games/fortune-gems.ts src/games/your-game.ts
```

### Step 2: Modify the Game Definition

```typescript
// src/games/your-game.ts
import type { GameDefinition } from "../config/GameDefinition";

export const yourGameDef: GameDefinition = {
  name: "Your Game Name",
  gameType: "payline",

  // Grid configuration
  reelCount: 5,              // Standard 5-reel
  visibleRows: 3,            // 3 visible rows
  symbolWidth: 120,
  symbolHeight: 100,
  reelSpacing: 10,

  // Define all symbols
  symbols: {
    // High-value symbols
    diamond:  { id: "diamond",  assetKey: "diamond",  type: "high", displayName: "Diamond" },
    ruby:     { id: "ruby",     assetKey: "ruby",     type: "high", displayName: "Ruby" },

    // Low-value symbols
    card_a:   { id: "card_a",   assetKey: "card_a",   type: "low",  displayName: "Ace" },
    card_k:   { id: "card_k",   assetKey: "card_k",   type: "low",  displayName: "King" },

    // Special symbols
    wild:     { id: "wild",     assetKey: "wild",     type: "special", displayName: "Wild" },
    scatter:  { id: "scatter",  assetKey: "scatter",  type: "scatter", displayName: "Scatter" },
  },

  // Reel strips (weighted distribution)
  reels: [
    {
      symbolPool: ["diamond", "ruby", "card_a", "card_k", "wild"],
      strip: [
        "card_k", "card_a", "ruby", "card_k", "diamond", "card_a",
        "card_k", "wild", "card_a", "ruby", "card_k", "card_a",
        // ... more symbols for weighted distribution
      ],
    },
    // ... more reels
  ],

  // Pay lines (row indices for each reel)
  payLines: [
    [1, 1, 1, 1, 1],  // Middle row
    [0, 0, 0, 0, 0],  // Top row
    [2, 2, 2, 2, 2],  // Bottom row
    [0, 1, 2, 1, 0],  // V shape
    [2, 1, 0, 1, 2],  // Inverted V
  ],

  // Paytable (bet multipliers for 3+ matches)
  paytable: {
    diamond: 50,   // 50x bet for 3 diamonds
    ruby: 30,
    card_a: 10,
    card_k: 8,
  },

  wildSymbol: "wild",

  // Asset bundles to load
  coreBundles: ["symbols", "ui-buttons-spin", "ui-meters"],
  backgroundBundles: ["ui-popups"],
  manifest: defaultManifest,
};
```

### Step 3: Use Your Game in main.ts

```typescript
// src/main.ts
import { yourGameDef } from "./games/your-game";

// Replace fortuneGemsDef with yourGameDef everywhere
const assetLoader = new AssetLoader(yourGameDef.manifest);
// ...
const layout = deriveLayout(yourGameDef);
const scene = new Scene(yourGameDef, layout, assetLoader);
```

---

## Adding a New Symbol Type

### Step 1: Add to GameDefinition Types

```typescript
// src/config/GameDefinition.ts
export type SymbolType = "high" | "low" | "special" | "scatter" | "bonus" | "jackpot";

export interface SymbolConfig {
  id: string;
  assetKey: string;
  type: SymbolType;
  displayName?: string;
  // Add new properties as needed
  jackpotTier?: "mini" | "minor" | "major" | "grand";
}
```

### Step 2: Add to Your Game Config

```typescript
// src/games/your-game.ts
symbols: {
  jackpot_grand: {
    id: "jackpot_grand",
    assetKey: "jackpot_grand",
    type: "jackpot",
    displayName: "Grand Jackpot",
    jackpotTier: "grand",
  },
  // ...
}
```

### Step 3: Handle in Win Evaluation

```typescript
// src/core/WinEvaluator.ts
// Add logic to check for jackpot symbols
function checkJackpotWin(grid: string[][], def: GameDefinition) {
  const jackpotSymbols = Object.values(def.symbols)
    .filter(s => s.type === "jackpot");
  // ...
}
```

---

## Adding a New Feature (Example: Jackpot)

This walkthrough shows how to add a Jackpot feature following the existing patterns.

### Step 1: Create the Model

```typescript
// src/model/JackpotModel.ts

export interface JackpotTier {
  name: string;
  value: number;
  triggerCount: number;  // How many symbols needed
}

export interface JackpotConfig {
  tiers: Record<string, JackpotTier>;
  jackpotSymbol: string;
}

export class JackpotModel {
  private config: JackpotConfig;
  private _lastWonTier: string | null = null;
  private _lastWonAmount: number = 0;

  constructor(config: JackpotConfig) {
    this.config = config;
  }

  get tiers(): Record<string, JackpotTier> {
    return this.config.tiers;
  }

  get jackpotSymbol(): string {
    return this.config.jackpotSymbol;
  }

  get lastWonTier(): string | null {
    return this._lastWonTier;
  }

  get lastWonAmount(): number {
    return this._lastWonAmount;
  }

  /**
   * Check if a jackpot was won based on symbol count
   */
  checkWin(jackpotSymbolCount: number): { tier: string; amount: number } | null {
    for (const [tierId, tier] of Object.entries(this.config.tiers)) {
      if (jackpotSymbolCount >= tier.triggerCount) {
        return { tier: tierId, amount: tier.value };
      }
    }
    return null;
  }

  /**
   * Record a jackpot win
   */
  applyWin(tier: string, amount: number): void {
    this._lastWonTier = tier;
    this._lastWonAmount = amount;
  }

  reset(): void {
    this._lastWonTier = null;
    this._lastWonAmount = 0;
  }
}
```

### Step 2: Create the Controller

```typescript
// src/controller/JackpotController.ts

import type { JackpotModel } from "../model/JackpotModel";
import type { EventBus } from "../core/EventBus";
import type { GameDefinition } from "../config/GameDefinition";
import { GameEvent } from "../core/types";

export interface JackpotControllerDeps {
  model: JackpotModel;
  eventBus: EventBus;
  gameDef: GameDefinition;
}

export class JackpotController {
  private model: JackpotModel;
  private eventBus: EventBus;
  private gameDef: GameDefinition;

  // Callback for UI to show jackpot animation
  public onJackpotWon: ((tier: string, amount: number) => void) | null = null;

  constructor(deps: JackpotControllerDeps) {
    this.model = deps.model;
    this.eventBus = deps.eventBus;
    this.gameDef = deps.gameDef;

    this.registerEvents();
  }

  private registerEvents(): void {
    // Check for jackpot when result is received
    this.eventBus.on(GameEvent.RESULT_RECEIVED, (data) => {
      this.checkForJackpot(data.reelStops);
    });
  }

  /**
   * Count jackpot symbols and check for win
   */
  private checkForJackpot(reelStops: string[][]): void {
    const jackpotSymbol = this.model.jackpotSymbol;
    let count = 0;

    for (const reel of reelStops) {
      for (const symbol of reel) {
        if (symbol === jackpotSymbol) count++;
      }
    }

    const win = this.model.checkWin(count);
    if (win) {
      this.model.applyWin(win.tier, win.amount);
      console.log(`[JackpotController] JACKPOT WON! Tier: ${win.tier}, Amount: ${win.amount}`);
      this.onJackpotWon?.(win.tier, win.amount);
    }
  }

  /**
   * Reset jackpot state for next spin
   */
  reset(): void {
    this.model.reset();
  }
}
```

### Step 3: Create UI Component

```typescript
// src/view/ui/JackpotDisplay.ts

import { Container, Graphics, Text } from "pixi.js";
import type { JackpotModel } from "../../model/JackpotModel";

export class JackpotDisplay extends Container {
  private model: JackpotModel;
  private tierDisplays: Map<string, Text> = new Map();
  private winPopup: Container | null = null;

  constructor(model: JackpotModel) {
    super();
    this.model = model;
    this.createDisplays();
  }

  private createDisplays(): void {
    let y = 0;

    for (const [tierId, tier] of Object.entries(this.model.tiers)) {
      // Tier name label
      const label = new Text(tier.name, {
        fontSize: 14,
        fill: 0xffd700,
        fontFamily: "Arial",
        fontWeight: "bold",
      });
      label.position.set(0, y);
      this.addChild(label);

      // Tier value
      const value = new Text(tier.value.toLocaleString(), {
        fontSize: 16,
        fill: 0xffffff,
        fontFamily: "Arial",
      });
      value.position.set(80, y);
      this.tierDisplays.set(tierId, value);
      this.addChild(value);

      y += 24;
    }
  }

  /**
   * Show jackpot win animation
   */
  showWin(tier: string, amount: number): void {
    // Create popup
    this.winPopup = new Container();

    const bg = new Graphics()
      .beginFill(0x000000, 0.8)
      .drawRoundedRect(-100, -50, 200, 100, 12)
      .endFill();
    this.winPopup.addChild(bg);

    const text = new Text(`${tier.toUpperCase()} JACKPOT!\n${amount.toLocaleString()}`, {
      fontSize: 24,
      fill: 0xffd700,
      fontFamily: "Arial",
      fontWeight: "bold",
      align: "center",
    });
    text.anchor.set(0.5);
    this.winPopup.addChild(text);

    this.winPopup.position.set(100, 100);
    this.addChild(this.winPopup);
  }

  hideWin(): void {
    if (this.winPopup) {
      this.removeChild(this.winPopup);
      this.winPopup.destroy({ children: true });
      this.winPopup = null;
    }
  }

  /**
   * Update jackpot values (e.g., progressive increases)
   */
  updateValues(values: Record<string, number>): void {
    for (const [tierId, value] of Object.entries(values)) {
      const display = this.tierDisplays.get(tierId);
      if (display) {
        display.text = value.toLocaleString();
      }
    }
  }
}
```

### Step 4: Wire in main.ts

```typescript
// src/main.ts

import { JackpotModel } from "./model/JackpotModel";
import { JackpotController } from "./controller/JackpotController";
import { JackpotDisplay } from "./view/ui/JackpotDisplay";

// In the initialization section...

// Create jackpot model (only if game has jackpot config)
const jackpotModel = fortuneGemsDef.jackpot
  ? new JackpotModel(fortuneGemsDef.jackpot)
  : null;

// Create jackpot controller
const jackpotController = jackpotModel
  ? new JackpotController({
      model: jackpotModel,
      eventBus,
      gameDef: fortuneGemsDef,
    })
  : null;

// Create jackpot display
const jackpotDisplay = jackpotModel
  ? new JackpotDisplay(jackpotModel)
  : null;

if (jackpotDisplay) {
  jackpotDisplay.position.set(500, 20);
  app.stage.addChild(jackpotDisplay);
}

// Wire jackpot win callback
if (jackpotController && jackpotDisplay) {
  jackpotController.onJackpotWon = (tier, amount) => {
    jackpotDisplay.showWin(tier, amount);
    playerModel.applyWin(amount);

    // Hide after delay
    setTimeout(() => {
      jackpotDisplay.hideWin();
    }, 3000);
  };
}
```

### Step 5: Add to GameDefinition

```typescript
// src/config/GameDefinition.ts
export interface GameDefinition {
  // ... existing fields
  jackpot?: {
    tiers: Record<string, {
      name: string;
      value: number;
      triggerCount: number;
    }>;
    jackpotSymbol: string;
  };
}
```

---

## Adding UI Components

### Pattern: Container-Based Component

```typescript
// src/view/ui/YourComponent.ts

import { Container, Graphics, Text } from "pixi.js";

export class YourComponent extends Container {
  private bg: Graphics;
  private label: Text;

  // Callback for user interaction
  public onClick: (() => void) | null = null;

  constructor(width: number, height: number) {
    super();
    this.createUI(width, height);
  }

  private createUI(width: number, height: number): void {
    // Background
    this.bg = new Graphics()
      .beginFill(0x222244)
      .drawRoundedRect(0, 0, width, height, 8)
      .endFill();
    this.addChild(this.bg);

    // Label
    this.label = new Text("Your Component", {
      fontSize: 14,
      fill: 0xffffff,
    });
    this.label.position.set(10, 10);
    this.addChild(this.label);

    // Interaction
    this.eventMode = "static";
    this.cursor = "pointer";
    this.on("pointertap", () => this.onClick?.());
  }

  // Public API to update component
  setText(text: string): void {
    this.label.text = text;
  }

  setEnabled(enabled: boolean): void {
    this.alpha = enabled ? 1 : 0.5;
    this.eventMode = enabled ? "static" : "none";
  }
}
```

### Adding to HUD

```typescript
// src/view/ui/HUD.ts

private yourComponent: YourComponent;

// In createControlBar():
this.yourComponent = new YourComponent(100, 40);
this.yourComponent.position.set(300, 10);
this.yourComponent.onClick = () => {
  // Handle click or delegate via callback
};
this.addChild(this.yourComponent);
```

---

## Common Patterns

### 1. Model with Dirty-Checking

```typescript
class MyModel {
  private _value = 0;
  private _dirty = false;

  get value(): number { return this._value; }
  get isDirty(): boolean { return this._dirty; }

  setValue(v: number): void {
    if (v !== this._value) {
      this._value = v;
      this._dirty = true;
    }
  }

  clearDirty(): void {
    this._dirty = false;
  }
}
```

### 2. Feature Controller Pattern

```typescript
interface FeatureControllerDeps {
  model: FeatureModel;
  scene: Scene;
  eventBus: EventBus;
  gameDef: GameDefinition;
}

class FeatureController {
  constructor(deps: FeatureControllerDeps) {
    // Store deps
    // Register event listeners
  }

  // Callbacks for UI hooks
  public onFeatureTriggered: ((data: any) => void) | null = null;

  // Internal event handlers
  private handleResultReceived(data: any): void { ... }

  // Public API
  toggle(): void { ... }
  reset(): void { ... }
}
```

### 3. Optional Feature with Null Check

```typescript
// In main.ts
const featureModel = gameDef.feature ? new FeatureModel(gameDef.feature) : null;
const featureController = featureModel ? new FeatureController({ ... }) : null;

// Usage
featureController?.toggle();
```

### 4. Event-Based Communication

```typescript
// Define event in types.ts
export enum GameEvent {
  JACKPOT_WON = "jackpot_won",
}

// Emit from controller
eventBus.emit(GameEvent.JACKPOT_WON, { tier: "grand", amount: 10000 });

// Listen anywhere
eventBus.on(GameEvent.JACKPOT_WON, (data) => {
  console.log(`Jackpot won: ${data.tier} - ${data.amount}`);
});
```

---

## Debug Tools (Development Only)

The framework includes a browser console debug API for testing features without waiting for random results. All debug code is **automatically stripped from production builds** via `import.meta.env.DEV` guards and esbuild `drop`.

### Using the Debug Console API

Open your browser DevTools console (F12) and use:

```js
// Force a 3-of-a-kind win on the middle payline (index 0)
debug.win("gem_red")

// Force a win on a specific payline (index 3 = top row)
debug.win("gem_red", 3)

// Force a win with a specific multiplier
debug.win("gem_red", 0, "mult_5x")

// Force a completely custom reel grid (4 reels x 3 rows)
debug.result([
  ["gem_red", "gem_red", "gem_red"],   // reel 0: top, mid, bot
  ["gem_red", "gem_red", "gem_red"],   // reel 1
  ["gem_red", "gem_red", "gem_red"],   // reel 2
  ["mult_5x", "mult_2x", "mult_3x"],  // reel 3 (multiplier)
])

// Normal spin (no override)
debug.spin()

// Print all available symbol IDs
debug.symbols()

// Print all payline patterns
debug.paylines()
```

### How It Works

1. `debug.win()` / `debug.result()` sets a **one-shot** forced result in `DebugHelper`
2. Auto-triggers a spin via `gameController.spin()`
3. When the server responds, `SocketService` intercepts the result and replaces `reelStops` with the forced grid
4. The rest of the flow (reel stop, win evaluation, animation) runs normally
5. The forced result is **consumed after one spin** — next spin is normal

### Key Files

| File | Role |
|------|------|
| `src/debug/DebugHelper.ts` | Builds forced grids, stores one-shot result |
| `src/services/SocketService.ts` | Intercepts server result and applies override |
| `src/main.ts` | Exposes `window.debug` API (inside `import.meta.env.DEV` guard) |
| `vite.config.ts` | Strips `console.*` and `debugger` from production builds |

### Adding Debug Commands for New Features

When adding a new feature, extend the debug API in `main.ts`:

```typescript
if (import.meta.env.DEV) {
  (window as any).debug = {
    // ... existing commands
    yourFeature: () => {
      // Trigger your feature for testing
    },
  };
}
```

### Production Safety

| Guard | What it does |
|-------|-------------|
| `import.meta.env.DEV` | Wraps debug code — tree-shaken to nothing in production |
| `esbuild.drop: ["console"]` | Removes all `console.log/warn/error` from production bundle |
| One-shot pattern | Forced results auto-clear, preventing accidental leaks |

---

## Checklist for New Features

- [ ] Created Model (state + business logic)
- [ ] Created Controller (orchestration + event handling)
- [ ] Created UI Component (display + user input)
- [ ] Added config to GameDefinition types
- [ ] Added config to example game file
- [ ] Wired in main.ts
- [ ] Added event types if needed
- [ ] Tested feature toggle on/off
- [ ] Tested with spin flow
- [ ] Updated documentation
