// ui/notifications.js — Floating text messages (+coins, alerts)
const Notifications = {
  messages: [],

  show(text, x, y, color = '#fff', duration = 2000) {
    this.messages.push({
      text,
      x: x || CONFIG.CANVAS_WIDTH / 2,
      y: y || CONFIG.CANVAS_HEIGHT / 2,
      color,
      duration,
      elapsed: 0,
      startY: y || CONFIG.CANVAS_HEIGHT / 2,
    });
  },

  showCoin(amount, x, y) {
    this.show(`+${amount} 金币`, x, y - 20, '#f1c40f', 1500);
  },

  showTip(amount, x, y) {
    this.show(`+${amount} 小费!`, x, y - 30, '#e67e22', 1800);
  },

  showReputation(amount, x, y) {
    this.show(`+${amount} 声望`, x, y - 10, '#2ecc71', 1200);
  },

  showCustomerLost(x, y) {
    this.show('顾客走了...', x, y, '#e74c3c', 1500);
  },

  showEraUnlocked(eraName) {
    this.show(`${eraName} 解锁!`, CONFIG.CANVAS_WIDTH / 2, CONFIG.CANVAS_HEIGHT / 2 - 40, '#ffd700', 4000);
  },

  update(dt) {
    for (const msg of this.messages) {
      msg.elapsed += dt;
      msg.y = msg.startY - (msg.elapsed / msg.duration) * 40;
    }
    // Remove expired
    this.messages = this.messages.filter(m => m.elapsed < m.duration);
  },

  render(ctx) {
    for (const msg of this.messages) {
      const progress = msg.elapsed / msg.duration;
      const alpha = 1 - progress;
      ctx.globalAlpha = alpha;
      Canvas.pixelText(ctx, msg.text, Math.round(msg.x), Math.round(msg.y), 14, msg.color, 'center');
    }
    ctx.globalAlpha = 1;
  },
};
