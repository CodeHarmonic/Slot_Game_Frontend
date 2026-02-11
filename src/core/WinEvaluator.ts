/**
 * WinEvaluator
 * ----------------
 * Pure function for client-side win evaluation.
 * Used as fallback when the server doesn't provide winLines (offline dev).
 *
 * For each payline, checks if all symbols match (wild substitutes for any).
 * Applies multiplier from the multiplier reel (middle row).
 */

import type { GameDefinition } from "../config/GameDefinition";
import type { WinLine } from "../model/SpinResultModel";

export interface EvalResult {
  winLines: WinLine[];
  totalWin: number;
  multiplier: number;
}

export function evaluateWins(
  grid: string[][],
  def: GameDefinition,
  bet: number
): EvalResult {
  const winLines: WinLine[] = [];
  const regularReels = def.multiplier ? def.multiplier.reelIndex : def.reelCount;

  // Check each payline
  for (let i = 0; i < (def.payLines?.length ?? 0); i++) {
    const line = def.payLines![i];
    const symbols: string[] = [];

    for (let reel = 0; reel < regularReels; reel++) {
      if (reel < grid.length && line[reel] < grid[reel].length) {
        symbols.push(grid[reel][line[reel]]);
      }
    }

    if (symbols.length < regularReels) continue;

    // Find base symbol (first non-wild)
    const base = symbols.find(s => s !== def.wildSymbol) ?? symbols[0];
    if (!base) continue;

    const allMatch = symbols.every(s => s === base || s === def.wildSymbol);

    if (allMatch && def.paytable[base]) {
      winLines.push({
        lineId: i,
        symbol: base,
        count: regularReels,
        winAmount: def.paytable[base] * bet,
      });
    }
  }

  // Multiplier from multiplier reel (middle row)
  let multiplier = 1;
  if (def.multiplier && grid[def.multiplier.reelIndex]) {
    const multReel = grid[def.multiplier.reelIndex];
    const mid = multReel[Math.floor(def.visibleRows / 2)];
    multiplier = def.multiplier.values[mid] ?? 1;
  }

  const totalWin = winLines.reduce((s, w) => s + w.winAmount, 0) * multiplier;

  return { winLines, totalWin, multiplier };
}
