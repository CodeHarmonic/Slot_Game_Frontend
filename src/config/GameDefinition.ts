/**
 * GameDefinition
 * ----------------
 * Defines the shape of a complete slot game configuration.
 * Each game (Fortune Gems, Jungle Ways, etc.) provides one of these.
 * To switch games, swap the import in main.ts.
 */

import type { AssetManifest } from "../assets/AssetManifest";

// ---- Symbol Types ----

export type SymbolType = "high" | "low" | "special" | "multiplier";

export interface SymbolDef {
  id: string;
  assetKey: string;
  type: SymbolType;
  displayName: string;
}

// ---- Game Types ----

export type GameType = "payline" | "ways" | "cluster";

// ---- Per-Reel Definition ----

export interface ReelDef {
  /** Symbol IDs this reel draws from during spin */
  symbolPool: string[];
  /** Full reel strip — order matters for weighted distribution */
  strip: string[];
}

// ---- Main Game Definition ----

export interface GameDefinition {
  name: string;
  gameType: GameType;

  // Grid layout
  reelCount: number;
  visibleRows: number;
  symbolWidth: number;
  symbolHeight: number;
  reelSpacing: number;

  // Symbols
  symbols: Record<string, SymbolDef>;

  // Per-reel config (length must equal reelCount)
  reels: ReelDef[];

  // Win evaluation
  payLines?: number[][];
  paytable: Record<string, number>;
  wildSymbol?: string;

  // Multiplier reel (optional — only for games with one)
  multiplier?: {
    reelIndex: number;
    values: Record<string, number>;
  };

  // Extra Bet mode (optional — bonus betting mode)
  extraBet?: {
    costMultiplier: number;           // e.g., 1.5 = +50% cost
    multiplierPool: string[];         // Symbols available in Extra Bet mode (no 1x)
  };

  // Asset loading
  coreBundles: string[];
  backgroundBundles?: string[];
  manifest: AssetManifest;
}

// ---- Layout passed to Reel / SymbolView ----

export interface ReelLayout {
  symbolWidth: number;
  symbolHeight: number;
  visibleRows: number;
  visibleHeight: number;
}

// ---- Derived layout computed once from GameDefinition ----

export interface DerivedLayout {
  visibleHeight: number;
  reelWidth: number;
  totalWidth: number;
}

export function deriveLayout(def: GameDefinition): DerivedLayout {
  const visibleHeight = def.visibleRows * def.symbolHeight;
  const reelWidth = def.symbolWidth;
  const totalWidth =
    def.reelCount * reelWidth + (def.reelCount - 1) * def.reelSpacing;
  return { visibleHeight, reelWidth, totalWidth };
}
