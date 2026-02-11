import { Container, Graphics, Text, Sprite, Texture } from "pixi.js";
import { SpinButton } from "./SpinButton";
import type { PlayerModel } from "../../model/PlayerModel";
import type { GameStateModel } from "../../model/GameStateModel";
import type { ExtraBetModel } from "../../model/ExtraBetModel";
import type { AssetLoader } from "../../assets/AssetLoader";
import type { HUDDeps } from "../../core/GameServices";
import { GameState } from "../../core/types";

const BET_LEVELS = [10, 20, 50, 100, 200, 500];

/**
 * HUD
 * ----------------
 * Displays player info (balance, total win) and game controls
 * (bet adjustment, spin button). Laid out as two horizontal bars:
 *
 *   [Info Bar]    — coin + balance (left) | TOTAL WIN (center) | settings (right)
 *   [Control Bar] — bet -/+ (left) | SPIN (center) | auto-spin / info (right)
 *
 * Uses texture assets from AssetLoader where available, falls back to Graphics.
 * Reads from PlayerModel and GameStateModel each frame via update().
 *
 * Uses HUDDeps for grouped dependency injection (reduces constructor params).
 */
export class HUD extends Container {
  private playerModel: PlayerModel;
  private gameStateModel: GameStateModel;
  private extraBetModel: ExtraBetModel | null;
  private assetLoader: AssetLoader;
  private onBetChange: (bet: number) => void;
  private hudWidth: number;

  // Display elements
  private balanceValue: Text;
  private winValue: Text;
  private betValue: Text;
  private spinButton: SpinButton;
  private autoSpinButton: Container | null = null;
  private autoSpinCountLabel: Text | null = null;
  private extraBetButton: Container | null = null;
  private extraBetLabel: Text | null = null;

  // Dirty-checking cache
  private cachedBalance = -1;
  private cachedBet = -1;
  private cachedWin = -1;
  private cachedState = "";
  private cachedAutoSpinCount = -1;
  private cachedExtraBet = false;

  // Bet control
  private betIndex = 0;

  // Callbacks
  public onAutoSpinClick: (() => void) | null = null;
  public onExtraBetToggle: (() => void) | null = null;
  public onStopClick: (() => void) | null = null;

  /**
   * Create HUD with grouped dependencies.
   * @param deps - Grouped dependencies (models, callbacks, assetLoader, width)
   */
  constructor(deps: HUDDeps) {
    super();
    this.playerModel = deps.models.player;
    this.gameStateModel = deps.models.gameState;
    this.extraBetModel = deps.models.extraBet ?? null;
    this.onBetChange = deps.callbacks.onBetChange;
    this.hudWidth = deps.width;
    this.assetLoader = deps.assetLoader;

    // Sync betIndex to current model value
    this.betIndex = BET_LEVELS.indexOf(this.playerModel.bet);
    if (this.betIndex === -1) this.betIndex = 0;

    // Placeholder — overwritten by build methods
    this.balanceValue = new Text("");
    this.winValue = new Text("");
    this.betValue = new Text("");
    this.spinButton = null!;

    this.buildInfoBar();
    this.buildControlBar(deps.callbacks.onSpinClick);
    this.forceUpdate();
  }

  // ---- Info Bar (balance + total win + settings) ----

  private buildInfoBar(): void {
    const y = 0;
    const h = 40;

    // Background
    const bg = new Graphics()
      .beginFill(0x1a1a2e, 0.95)
      .drawRoundedRect(0, y, this.hudWidth, h, 8)
      .endFill();
    this.addChild(bg);

    // Gold accent line
    const accent = new Graphics()
      .beginFill(0xc9a44a)
      .drawRect(0, y, this.hudWidth, 2)
      .endFill();
    this.addChild(accent);

    // -- Left: Coin icon + Balance --
    const coinTexture = this.assetLoader.getAsset<Texture>("meter-coin");
    if (coinTexture) {
      const coin = new Sprite(coinTexture);
      coin.anchor.set(0.5);
      coin.scale.set(0.18);
      coin.position.set(18, y + h / 2);
      this.addChild(coin);
    } else {
      const coin = new Graphics()
        .beginFill(0xffd700)
        .drawCircle(18, y + h / 2, 8)
        .endFill();
      this.addChild(coin);
    }

    // Balance value
    this.balanceValue = new Text("0.00", {
      fontSize: 13, fill: 0xffd700, fontWeight: "bold", fontFamily: "Arial",
    });
    this.balanceValue.anchor.set(0, 0.5);
    this.balanceValue.position.set(32, y + h / 2);
    this.addChild(this.balanceValue);

    // -- Center: Total Win frame + text --
    const winFrameTexture = this.assetLoader.getAsset<Texture>("meter-total-win");
    if (winFrameTexture) {
      const winFrame = new Sprite(winFrameTexture);
      winFrame.anchor.set(0.5);
      const targetW = 220;
      winFrame.scale.set(targetW / winFrameTexture.width);
      winFrame.position.set(this.hudWidth / 2, y + h / 2);
      this.addChild(winFrame);
    }

    this.winValue = new Text("TOTAL WIN: 0", {
      fontSize: 13, fill: 0xffffff, fontWeight: "bold", fontFamily: "Arial",
    });
    this.winValue.anchor.set(0.5, 0.5);
    this.winValue.position.set(this.hudWidth / 2, y + h / 2);
    this.addChild(this.winValue);

    // -- Right: Settings icon --
    const settingsTexture = this.assetLoader.getAsset<Texture>("panel-settings-icon");
    if (settingsTexture) {
      const settingsBtn = new Sprite(settingsTexture);
      settingsBtn.anchor.set(0.5);
      settingsBtn.scale.set(34 / settingsTexture.width);
      settingsBtn.position.set(this.hudWidth - 22, y + h / 2);
      settingsBtn.eventMode = "static";
      settingsBtn.cursor = "pointer";
      this.addChild(settingsBtn);
    } else {
      const gear = new Text("\u2699", {
        fontSize: 22, fill: 0x888888, fontFamily: "Arial",
      });
      gear.anchor.set(0.5);
      gear.position.set(this.hudWidth - 22, y + h / 2);
      gear.eventMode = "static";
      gear.cursor = "pointer";
      this.addChild(gear);
    }
  }

  // ---- Control Bar (bet controls + spin + utilities) ----

  private buildControlBar(onSpinClick: () => void): void {
    const y = 50;
    const h = 55;

    // Background
    const bg = new Graphics()
      .beginFill(0x12122a, 0.95)
      .drawRoundedRect(0, y, this.hudWidth, h, 8)
      .endFill();
    this.addChild(bg);

    // -- Far Left: Extra Bet Toggle --
    const extraBetX = 30;
    const betCenterY = y + h / 2;

    this.extraBetButton = this.createExtraBetToggle(extraBetX, betCenterY);
    this.addChild(this.extraBetButton);

    // -- Left: Bet Controls --
    const betCenterX = 110;
    const btnSize = 32;

    // Minus button
    this.addChild(this.createAssetButton(
      "btn-bet-minus", "\u2013", btnSize,
      betCenterX - 45, betCenterY,
      () => this.decreaseBet()
    ));

    // "TOTAL BET" label
    const betLabel = new Text("TOTAL BET", {
      fontSize: 9, fill: 0x999999, fontFamily: "Arial",
    });
    betLabel.anchor.set(0.5, 1);
    betLabel.position.set(betCenterX, betCenterY - 2);
    this.addChild(betLabel);

    // Bet value
    this.betValue = new Text("10.00", {
      fontSize: 14, fill: 0xffffff, fontWeight: "bold", fontFamily: "Arial",
    });
    this.betValue.anchor.set(0.5, 0);
    this.betValue.position.set(betCenterX, betCenterY);
    this.addChild(this.betValue);

    // Plus button
    this.addChild(this.createAssetButton(
      "btn-bet-add", "+", btnSize,
      betCenterX + 45, betCenterY,
      () => this.increaseBet()
    ));

    // -- Center: Spin Button --
    this.spinButton = new SpinButton(onSpinClick, this.assetLoader);
    this.spinButton.position.set(this.hudWidth / 2, betCenterY);
    this.spinButton.onStopClick = () => this.onStopClick?.();
    this.addChild(this.spinButton);

    // -- Right: Utility icons --
    const rightBase = this.hudWidth - 55;
    const iconSize = 28;

    // Auto-spin button
    this.autoSpinButton = this.createAssetButton(
      "panel-auto-spin-icon", "\u21BB", iconSize,
      rightBase, betCenterY,
      () => this.onAutoSpinClick?.()
    );
    this.addChild(this.autoSpinButton);

    // Auto-spin remaining count label (hidden by default)
    this.autoSpinCountLabel = new Text("", {
      fontSize: 10,
      fontWeight: "bold",
      fill: 0xffd700,
      stroke: 0x000000,
      strokeThickness: 2,
    });
    this.autoSpinCountLabel.anchor.set(0.5);
    this.autoSpinCountLabel.position.set(rightBase, betCenterY + 18);
    this.autoSpinCountLabel.visible = false;
    this.addChild(this.autoSpinCountLabel);

    // Info
    this.addChild(this.createAssetButton(
      "panel-info-icon", "i", iconSize,
      rightBase + 36, betCenterY,
      () => {}
    ));
  }

  // ---- Helpers ----

  /**
   * Creates a button using a texture asset, falling back to a Graphics circle.
   */
  private createAssetButton(
    assetKey: string,
    fallbackLabel: string,
    targetSize: number,
    x: number,
    y: number,
    onClick: () => void
  ): Container {
    const btn = new Container();
    const texture = this.assetLoader.getAsset<Texture>(assetKey);

    if (texture) {
      const sprite = new Sprite(texture);
      sprite.anchor.set(0.5);
      sprite.scale.set(targetSize / texture.width);
      btn.addChild(sprite);
    } else {
      // Fallback: circle with text
      const r = targetSize / 2;
      const circle = new Graphics()
        .lineStyle(1.5, 0x555566)
        .beginFill(0x222244, 0.8)
        .drawCircle(0, 0, r)
        .endFill();
      btn.addChild(circle);

      const text = new Text(fallbackLabel, {
        fontSize: r * 1.2, fill: 0xffffff, fontWeight: "bold", fontFamily: "Arial",
      });
      text.anchor.set(0.5);
      btn.addChild(text);
    }

    btn.position.set(x, y);
    btn.eventMode = "static";
    btn.cursor = "pointer";
    btn.on("pointertap", onClick);
    btn.on("pointerover", () => { btn.alpha = 0.8; });
    btn.on("pointerout", () => { btn.alpha = 1; });

    return btn;
  }

  /**
   * Creates the Extra Bet toggle button with EX icon and ON/OFF label
   */
  private createExtraBetToggle(x: number, y: number): Container {
    const btn = new Container();

    // Background pill shape
    const bg = new Graphics()
      .beginFill(0x222244, 0.9)
      .lineStyle(1.5, 0x555566)
      .drawRoundedRect(-28, -16, 56, 32, 8)
      .endFill();
    btn.addChild(bg);
    (btn as any)._bg = bg;

    // "EX" label
    const exLabel = new Text("EX", {
      fontSize: 11,
      fontWeight: "bold",
      fill: 0xffd700,
      fontFamily: "Arial",
    });
    exLabel.anchor.set(0.5);
    exLabel.position.set(-10, -2);
    btn.addChild(exLabel);

    // ON/OFF indicator
    this.extraBetLabel = new Text("OFF", {
      fontSize: 8,
      fill: 0x888888,
      fontFamily: "Arial",
    });
    this.extraBetLabel.anchor.set(0.5);
    this.extraBetLabel.position.set(12, -2);
    btn.addChild(this.extraBetLabel);

    btn.position.set(x, y);
    btn.eventMode = "static";
    btn.cursor = "pointer";
    btn.on("pointertap", () => {
      if (this.gameStateModel.state === GameState.IDLE) {
        this.onExtraBetToggle?.();
      }
    });
    btn.on("pointerover", () => { btn.alpha = 0.8; });
    btn.on("pointerout", () => { btn.alpha = 1; });

    return btn;
  }

  // ---- Bet Controls ----

  private increaseBet(): void {
    if (this.gameStateModel.state !== GameState.IDLE) return;
    if (this.betIndex < BET_LEVELS.length - 1) {
      this.betIndex++;
      this.onBetChange(BET_LEVELS[this.betIndex]);
    }
  }

  private decreaseBet(): void {
    if (this.gameStateModel.state !== GameState.IDLE) return;
    if (this.betIndex > 0) {
      this.betIndex--;
      this.onBetChange(BET_LEVELS[this.betIndex]);
    }
  }

  // ---- Frame Update (dirty-checking) ----

  update(): void {
    const balance = this.playerModel.balance;
    const baseBet = this.playerModel.bet;
    const win = this.playerModel.lastWin;
    const state = this.gameStateModel.state;
    const extraBetActive = this.extraBetModel?.isActive ?? false;

    // Calculate display bet (effective bet when Extra Bet is ON)
    const displayBet = extraBetActive && this.extraBetModel
      ? this.extraBetModel.getEffectiveBet(baseBet)
      : baseBet;

    if (balance !== this.cachedBalance) {
      this.cachedBalance = balance;
      this.balanceValue.text = balance.toFixed(2);
    }

    // Re-check bet when either base bet OR extra bet status changes
    if (baseBet !== this.cachedBet || extraBetActive !== this.cachedExtraBet) {
      this.cachedBet = baseBet;
      this.betValue.text = displayBet.toFixed(2);
    }

    if (win !== this.cachedWin) {
      this.cachedWin = win;
      this.winValue.text = `TOTAL WIN: ${win > 0 ? win : 0}`;
    }

    if (state !== this.cachedState) {
      this.cachedState = state;
      if (state === GameState.IDLE) {
        this.spinButton.enable();
      } else if (state === GameState.SPINNING) {
        // Enter stop mode - button becomes STOP button
        this.spinButton.setStopMode(true);
      } else {
        // RESULT state - disable button until back to IDLE
        this.spinButton.disable();
      }
    }
  }

  private forceUpdate(): void {
    this.cachedBalance = -1;
    this.cachedBet = -1;
    this.cachedWin = -1;
    this.cachedState = "";
    this.cachedAutoSpinCount = -1;
    this.update();
  }

  /**
   * Update auto-spin remaining count display.
   * Called from main.ts when auto-spin state changes.
   */
  setAutoSpinCount(remaining: number): void {
    if (remaining === this.cachedAutoSpinCount) return;
    this.cachedAutoSpinCount = remaining;

    if (this.autoSpinCountLabel) {
      if (remaining > 0) {
        this.autoSpinCountLabel.text = remaining.toString();
        this.autoSpinCountLabel.visible = true;
      } else {
        this.autoSpinCountLabel.visible = false;
      }
    }

    // Tint auto-spin button when active
    if (this.autoSpinButton) {
      this.autoSpinButton.alpha = remaining > 0 ? 1 : 0.7;
    }
  }

  /**
   * Update Extra Bet toggle visual state.
   * Called from main.ts when extra bet is toggled.
   */
  setExtraBetActive(active: boolean): void {
    if (active === this.cachedExtraBet) return;
    this.cachedExtraBet = active;

    // Update bet display immediately (effective bet = base * 1.5 when ON)
    const baseBet = this.playerModel.bet;
    const displayBet = active && this.extraBetModel
      ? this.extraBetModel.getEffectiveBet(baseBet)
      : baseBet;
    this.betValue.text = displayBet.toFixed(2);

    if (this.extraBetLabel) {
      this.extraBetLabel.text = active ? "ON" : "OFF";
      this.extraBetLabel.style.fill = active ? 0x00ff00 : 0x888888;
    }

    if (this.extraBetButton) {
      const bg = (this.extraBetButton as any)._bg as Graphics;
      if (bg) {
        bg.clear();
        if (active) {
          bg.beginFill(0x2a4a2a, 0.95);
          bg.lineStyle(1.5, 0x00ff00);
        } else {
          bg.beginFill(0x222244, 0.9);
          bg.lineStyle(1.5, 0x555566);
        }
        bg.drawRoundedRect(-28, -16, 56, 32, 8);
        bg.endFill();
      }
    }
  }
}
