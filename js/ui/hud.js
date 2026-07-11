// ui/hud.js — Top bar (coins/reputation/era/date) + bottom buttons
const HUD = {
  buttons: [], // { id, rect, label, icon }

  render(ctx, gameState) {
    const era = ERA_DATA[gameState.currentEra];
    const eraColors = era.colors;

    // Top bar background
    Canvas.pixelRect(ctx, 0, 0, CONFIG.CANVAS_WIDTH, CONFIG.STORE_OFFSET_Y, eraColors.uiDark);

    // Coin display
    const coinX = 10;
    const coinY = 14;
    Canvas.pixelRect(ctx, coinX, coinY, 18, 18, '#f1c40f'); // coin icon
    Canvas.pixelRect(ctx, coinX + 3, coinY + 3, 3, 3, '#fff'); // coin shine
    Canvas.pixelText(ctx, `${gameState.coins}`, coinX + 24, coinY, 16, '#fff');

    // Reputation
    const repX = 130;
    Canvas.pixelRect(ctx, repX, coinY + 2, 14, 14, '#2ecc71'); // star icon
    Canvas.pixelText(ctx, `${gameState.reputation}`, repX + 20, coinY, 16, '#fff');

    // Era badge
    const eraX = 250;
    Canvas.pixelRect(ctx, eraX, coinY - 2, 80, 22, eraColors.ui);
    Canvas.pixelStroke(ctx, eraX, coinY - 2, 80, 22, eraColors.uiDark, 2);
    Canvas.pixelText(ctx, era.name, eraX + 40, coinY + 1, 12, eraColors.text, 'center');

    // Day counter
    const dayX = 360;
    Canvas.pixelText(ctx, `第${gameState.currentDay}天`, dayX, coinY, 14, '#ddd');

    // Era progress bar (top bar bottom)
    const progress = Progression.getEraProgress(gameState);
    if (!progress.done) {
      const barY = CONFIG.STORE_OFFSET_Y - 6;
      const barW = CONFIG.CANVAS_WIDTH;
      const barH = 6;
      Canvas.pixelRect(ctx, 0, barY, barW, barH, 'rgba(0,0,0,0.3)');

      // Show overall progress as the minimum of the three requirements
      const overall = Math.min(progress.coins, progress.reputation, progress.customersServed);
      const progressColor = overall >= 0.99 ? '#ffd700' : '#3498db';
      Canvas.pixelRect(ctx, 0, barY, Math.round(barW * overall), barH, progressColor);
    }

    // Bottom buttons
    const btnSize = 52;
    const btnMargin = 8;
    const btnY = CONFIG.CANVAS_HEIGHT - btnSize - 14;
    const totalBtnW = btnSize * 3 + btnMargin * 2;
    const btnStartX = (CONFIG.CANVAS_WIDTH - totalBtnW) / 2;

    const btnDefs = [
      { id: 'stock', label: '进货', color: '#3498db' },
      { id: 'upgrade', label: '升级', color: '#e67e22' },
      { id: 'collection', label: '收藏', color: '#9b59b6' },
    ];

    this.buttons = [];

    for (let i = 0; i < btnDefs.length; i++) {
      const bx = btnStartX + i * (btnSize + btnMargin);
      const by = btnY;

      // Button shadow
      Canvas.pixelRect(ctx, bx + 2, by + 2, btnSize, btnSize, 'rgba(0,0,0,0.3)');

      // Button background
      Canvas.pixelRect(ctx, bx, by, btnSize, btnSize, btnDefs[i].color);

      // Button highlight
      Canvas.pixelRect(ctx, bx + 2, by + 2, btnSize - 4, 4, 'rgba(255,255,255,0.25)');

      // Button text
      Canvas.pixelText(ctx, btnDefs[i].label, bx + btnSize / 2, by + btnSize / 2 - 6, 13, '#fff', 'center');

      this.buttons.push({
        id: btnDefs[i].id,
        rect: { x: bx, y: by, w: btnSize, h: btnSize },
      });
    }
  },

  getButtonAt(px, py) {
    for (const btn of this.buttons) {
      if (px >= btn.rect.x && px <= btn.rect.x + btn.rect.w &&
          py >= btn.rect.y && py <= btn.rect.y + btn.rect.h) {
        return btn.id;
      }
    }
    return null;
  },

  registerInputs() {
    Input.clearAll();
    for (const btn of this.buttons) {
      Input.register(btn.rect, (pos) => {
        Game.onHUDButton(btn.id);
      });
    }
  },
};
