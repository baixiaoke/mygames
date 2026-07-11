// canvas.js — Canvas wrapper: layers, resize, pixel scaling
const Canvas = {
  gameCanvas: null,
  gameCtx: null,
  uiCanvas: null,
  uiCtx: null,
  width: CONFIG.CANVAS_WIDTH,
  height: CONFIG.CANVAS_HEIGHT,

  init() {
    this.gameCanvas = document.getElementById('game-canvas');
    this.gameCtx = this.gameCanvas.getContext('2d');
    this.uiCanvas = document.getElementById('ui-canvas');
    this.uiCtx = this.uiCanvas.getContext('2d');

    this.gameCanvas.width = this.width;
    this.gameCanvas.height = this.height;
    this.uiCanvas.width = this.width;
    this.uiCanvas.height = this.height;

    // Pixel-art crispness
    [this.gameCtx, this.uiCtx].forEach(ctx => {
      ctx.imageSmoothingEnabled = false;
    });

    this.resize();
    window.addEventListener('resize', () => this.resize());
  },

  resize() {
    // CSS handles the scaling via vmin; canvas internal resolution is fixed
  },

  clearGame() {
    this.gameCtx.clearRect(0, 0, this.width, this.height);
  },

  clearUI() {
    this.uiCtx.clearRect(0, 0, this.width, this.height);
  },

  // Draw a pixel-art style rectangle with crisp edges
  pixelRect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  },

  // Draw a pixel-art style outlined rectangle
  pixelStroke(ctx, x, y, w, h, color, lineWidth = 2) {
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.strokeRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  },

  // Draw pixel-art text (rendered without anti-aliasing)
  pixelText(ctx, text, x, y, size, color, align = 'left') {
    ctx.fillStyle = color;
    ctx.font = `${size}px "SimHei", "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    ctx.fillText(text, Math.round(x), Math.round(y));
  },
};
