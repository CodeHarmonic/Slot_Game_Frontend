/**
 * Fortune Gems — Game Definition
 * ----------------
 * 4 reels (3 regular + 1 multiplier), 3 visible rows, 5 pay lines.
 * To create a new game, copy this file and change the values.
 */

import type { GameDefinition } from "../config/GameDefinition";
import { defaultManifest } from "../assets/AssetManifest";

export const fortuneGemsDef: GameDefinition = {
  name: "Fortune Gems",
  gameType: "payline",

  // Grid
  reelCount: 4,
  visibleRows: 3,
  symbolWidth: 120,
  symbolHeight: 100,
  reelSpacing: 10,

  // All symbols used in this game
  symbols: {
    gem_blue:  { id: "gem_blue",  assetKey: "gem_blue",  type: "high",    displayName: "Blue Gem" },
    gem_green: { id: "gem_green", assetKey: "gem_green", type: "high",    displayName: "Green Gem" },
    gem_red:   { id: "gem_red",   assetKey: "gem_red",   type: "high",    displayName: "Red Gem" },
    card_a:    { id: "card_a",    assetKey: "card_a",    type: "low",     displayName: "Ace" },
    card_j:    { id: "card_j",    assetKey: "card_j",    type: "low",     displayName: "Jack" },
    card_k:    { id: "card_k",    assetKey: "card_k",    type: "low",     displayName: "King" },
    card_q:    { id: "card_q",    assetKey: "card_q",    type: "low",     displayName: "Queen" },
    wild:      { id: "wild",      assetKey: "wild",      type: "special", displayName: "Wild" },
    mult_1x:   { id: "mult_1x",  assetKey: "mult_1x",  type: "multiplier", displayName: "1x" },
    mult_2x:   { id: "mult_2x",  assetKey: "mult_2x",  type: "multiplier", displayName: "2x" },
    mult_3x:   { id: "mult_3x",  assetKey: "mult_3x",  type: "multiplier", displayName: "3x" },
    mult_5x:   { id: "mult_5x",  assetKey: "mult_5x",  type: "multiplier", displayName: "5x" },
    mult_10x:  { id: "mult_10x", assetKey: "mult_10x", type: "multiplier", displayName: "10x" },
    mult_15x:  { id: "mult_15x", assetKey: "mult_15x", type: "multiplier", displayName: "15x" },
  },

  // Per-reel definitions: pool (random picks during spin) + strip (weighted distribution)
  reels: [
    {
      symbolPool: ["gem_blue", "gem_green", "gem_red", "card_a", "card_j", "card_k", "card_q", "wild"],
      strip: [
        "card_q", "card_j", "gem_green", "card_k", "card_a", "gem_blue", "card_j",
        "card_k", "wild", "card_q", "gem_red", "card_a", "card_k", "gem_green",
        "card_q", "card_j", "gem_red", "card_k", "card_a", "card_j",
      ],
    },
    {
      symbolPool: ["gem_blue", "gem_green", "gem_red", "card_a", "card_j", "card_k", "card_q", "wild"],
      strip: [
        "card_k", "gem_red", "card_a", "card_q", "card_k", "gem_green", "card_j",
        "card_q", "gem_blue", "card_k", "card_a", "wild", "card_q", "card_k",
        "gem_red", "card_j", "card_a", "gem_green", "card_k", "card_j",
      ],
    },
    {
      symbolPool: ["gem_blue", "gem_green", "gem_red", "card_a", "card_j", "card_k", "card_q", "wild"],
      strip: [
        "card_j", "card_q", "gem_blue", "card_a", "card_j", "gem_red", "card_q",
        "gem_green", "card_k", "card_a", "card_q", "card_k", "wild", "card_j",
        "gem_blue", "card_a", "card_k", "gem_red", "card_j", "card_q",
      ],
    },
    {
      symbolPool: ["mult_1x", "mult_2x", "mult_3x", "mult_5x", "mult_10x", "mult_15x"],
      strip: [
        "mult_1x", "mult_1x", "mult_1x", "mult_1x", "mult_1x", "mult_1x",
        "mult_2x", "mult_2x", "mult_2x", "mult_2x",
        "mult_3x", "mult_3x", "mult_3x",
        "mult_5x", "mult_5x",
        "mult_10x",
        "mult_15x",
      ],
    },
  ],

  // Pay lines (row indices across 3 regular reels)
  payLines: [
    [1, 1, 1], // middle
    [0, 1, 2], // diagonal top-left → bottom-right
    [2, 1, 0], // diagonal bottom-left → top-right
    [0, 0, 0], // top
    [2, 2, 2], // bottom
  ],

  // Paytable: payout multiplier for 3-of-a-kind
  paytable: {
    gem_red: 12,
    gem_blue: 9,
    gem_green: 7.2,
    card_a: 6,
    card_k: 4.8,
    card_q: 3,
    card_j: 1.2,
  },

  wildSymbol: "wild",

  // Multiplier reel (reel index 3 = last column)
  multiplier: {
    reelIndex: 3,
    values: {
      mult_1x: 1,
      mult_2x: 2,
      mult_3x: 3,
      mult_5x: 5,
      mult_10x: 10,
      mult_15x: 15,
    },
  },

  // Extra Bet mode: +50% cost, guaranteed 2x+ multiplier
  extraBet: {
    costMultiplier: 1.5,
    multiplierPool: ["mult_2x", "mult_3x", "mult_5x", "mult_10x", "mult_15x"],
  },

  // Asset bundles
  coreBundles: ["symbols", "symbols-multipliers", "ui-buttons-spin", "ui-buttons-bet", "ui-meters", "spine-symbol"],
  backgroundBundles: ["ui-panels-settings", "ui-popups-bonus", "ui-popups-errors"],
  manifest: defaultManifest,
};
