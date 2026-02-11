import { Container, Graphics, Text } from "pixi.js";
import { AutoSpinModel, AutoSpinConfig } from "../../model/AutoSpinModel";

/**
 * AutoSpinPanel
 * ----------------
 * Modal panel for configuring auto-spin settings.
 * Shows spin count presets and stop condition toggles.
 */
export class AutoSpinPanel extends Container {
  private background: Graphics;
  private selectedSpins = 10;
  private stopOnWin = false;
  private spinButtons: Container[] = [];
  private stopOnWinButton: Container | null = null;

  public onStart: ((config: AutoSpinConfig) => void) | null = null;
  public onClose: (() => void) | null = null;

  constructor(private panelWidth: number = 300) {
    super();

    // Semi-transparent overlay
    const overlay = new Graphics()
      .beginFill(0x000000, 0.5)
      .drawRect(-1000, -1000, 3000, 3000)
      .endFill();
    overlay.eventMode = "static";
    overlay.on("pointertap", () => this.close());
    this.addChild(overlay);

    // Panel background
    this.background = new Graphics();
    this.addChild(this.background);
    this.drawBackground();

    this.buildUI();
    this.visible = false;
  }

  private drawBackground(): void {
    this.background.clear();
    this.background.beginFill(0x1a1a2e, 0.98);
    this.background.lineStyle(2, 0xc9a44a);
    this.background.drawRoundedRect(0, 0, this.panelWidth, 280, 12);
    this.background.endFill();
  }

  private buildUI(): void {
    const padding = 20;
    let y = padding;

    // Title
    const title = new Text("AUTO SPIN", {
      fontSize: 18,
      fontWeight: "bold",
      fill: 0xffd700,
    });
    title.anchor.set(0.5, 0);
    title.position.set(this.panelWidth / 2, y);
    this.addChild(title);
    y += 40;

    // Spin count label
    const countLabel = new Text("Number of Spins", {
      fontSize: 12,
      fill: 0xaaaaaa,
    });
    countLabel.position.set(padding, y);
    this.addChild(countLabel);
    y += 25;

    // Spin count buttons
    const buttonWidth = 55;
    const buttonGap = 10;
    const totalButtonWidth = AutoSpinModel.SPIN_PRESETS.length * buttonWidth + (AutoSpinModel.SPIN_PRESETS.length - 1) * buttonGap;
    let buttonX = (this.panelWidth - totalButtonWidth) / 2;

    for (const count of AutoSpinModel.SPIN_PRESETS) {
      const btn = this.createSpinCountButton(count, buttonWidth);
      btn.position.set(buttonX, y);
      this.addChild(btn);
      this.spinButtons.push(btn);
      buttonX += buttonWidth + buttonGap;
    }
    y += 50;

    // Stop conditions label
    const condLabel = new Text("Stop Conditions", {
      fontSize: 12,
      fill: 0xaaaaaa,
    });
    condLabel.position.set(padding, y);
    this.addChild(condLabel);
    y += 25;

    // Stop on any win toggle
    this.stopOnWinButton = this.createToggleButton("Stop on any win", this.panelWidth - padding * 2);
    this.stopOnWinButton.position.set(padding, y);
    this.addChild(this.stopOnWinButton);
    y += 50;

    // Start button
    const startBtn = this.createStartButton();
    startBtn.position.set(this.panelWidth / 2, y + 10);
    this.addChild(startBtn);

    // Close button (X)
    const closeBtn = this.createCloseButton();
    closeBtn.position.set(this.panelWidth - 15, 15);
    this.addChild(closeBtn);

    // Select default
    this.updateSpinSelection();
  }

  private createSpinCountButton(count: number, width: number): Container {
    const btn = new Container();

    const bg = new Graphics()
      .beginFill(0x222244)
      .lineStyle(1, 0x555566)
      .drawRoundedRect(0, 0, width, 36, 6)
      .endFill();
    btn.addChild(bg);

    const label = new Text(count.toString(), {
      fontSize: 14,
      fontWeight: "bold",
      fill: 0xffffff,
    });
    label.anchor.set(0.5);
    label.position.set(width / 2, 18);
    btn.addChild(label);

    btn.eventMode = "static";
    btn.cursor = "pointer";
    btn.on("pointertap", () => {
      this.selectedSpins = count;
      this.updateSpinSelection();
    });

    (btn as any)._count = count;
    (btn as any)._bg = bg;

    return btn;
  }

  private updateSpinSelection(): void {
    for (const btn of this.spinButtons) {
      const bg = (btn as any)._bg as Graphics;
      const count = (btn as any)._count as number;
      const isSelected = count === this.selectedSpins;

      bg.clear();
      if (isSelected) {
        bg.beginFill(0xc9a44a);
        bg.lineStyle(1, 0xffd700);
      } else {
        bg.beginFill(0x222244);
        bg.lineStyle(1, 0x555566);
      }
      bg.drawRoundedRect(0, 0, 55, 36, 6);
      bg.endFill();
    }
  }

  private createToggleButton(labelText: string, width: number): Container {
    const btn = new Container();

    const bg = new Graphics()
      .beginFill(0x222244)
      .lineStyle(1, 0x555566)
      .drawRoundedRect(0, 0, width, 36, 6)
      .endFill();
    btn.addChild(bg);

    const label = new Text(labelText, {
      fontSize: 12,
      fill: 0xffffff,
    });
    label.anchor.set(0, 0.5);
    label.position.set(12, 18);
    btn.addChild(label);

    // Checkbox
    const checkbox = new Graphics();
    checkbox.position.set(width - 30, 10);
    btn.addChild(checkbox);

    const updateCheckbox = () => {
      checkbox.clear();
      checkbox.lineStyle(2, this.stopOnWin ? 0xffd700 : 0x555566);
      checkbox.beginFill(this.stopOnWin ? 0xc9a44a : 0x222244);
      checkbox.drawRoundedRect(0, 0, 16, 16, 3);
      checkbox.endFill();
      if (this.stopOnWin) {
        checkbox.lineStyle(2, 0xffffff);
        checkbox.moveTo(3, 8);
        checkbox.lineTo(6, 12);
        checkbox.lineTo(13, 4);
      }
    };
    updateCheckbox();

    btn.eventMode = "static";
    btn.cursor = "pointer";
    btn.on("pointertap", () => {
      this.stopOnWin = !this.stopOnWin;
      updateCheckbox();
    });

    return btn;
  }

  private createStartButton(): Container {
    const btn = new Container();
    const width = 120;
    const height = 40;

    const bg = new Graphics()
      .beginFill(0x4CAF50)
      .lineStyle(2, 0x66BB6A)
      .drawRoundedRect(-width / 2, -height / 2, width, height, 8)
      .endFill();
    btn.addChild(bg);

    const label = new Text("START", {
      fontSize: 16,
      fontWeight: "bold",
      fill: 0xffffff,
    });
    label.anchor.set(0.5);
    btn.addChild(label);

    btn.eventMode = "static";
    btn.cursor = "pointer";
    btn.on("pointertap", () => this.startAutoSpin());
    btn.on("pointerover", () => { bg.tint = 0xdddddd; });
    btn.on("pointerout", () => { bg.tint = 0xffffff; });

    return btn;
  }

  private createCloseButton(): Container {
    const btn = new Container();

    const bg = new Graphics()
      .beginFill(0x333355, 0.8)
      .drawCircle(0, 0, 12)
      .endFill();
    btn.addChild(bg);

    const x = new Text("×", {
      fontSize: 18,
      fill: 0xaaaaaa,
    });
    x.anchor.set(0.5);
    x.position.set(0, -1);
    btn.addChild(x);

    btn.eventMode = "static";
    btn.cursor = "pointer";
    btn.on("pointertap", () => this.close());

    return btn;
  }

  private startAutoSpin(): void {
    const config: AutoSpinConfig = {
      totalSpins: this.selectedSpins,
      stopOnWin: this.stopOnWin,
      stopOnWinAmount: 0,
      stopOnBalanceBelow: 0,
    };

    this.visible = false;
    this.onStart?.(config);
  }

  show(): void {
    this.visible = true;
  }

  close(): void {
    this.visible = false;
    this.onClose?.();
  }
}
