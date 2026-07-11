// input.js — Unified click/touch handler, hit-test dispatching
const Input = {
  handlers: [],       // { rect: {x,y,w,h}, callback, id }
  nextHandlerId: 0,

  init() {
    const uiCanvas = Canvas.uiCanvas;
    // UI canvas gets the events for hit-testing
    uiCanvas.style.pointerEvents = 'auto';

    uiCanvas.addEventListener('click', (e) => this.handleEvent(e));
    uiCanvas.addEventListener('mousedown', (e) => this.handleEvent(e));
    uiCanvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.handleEvent(e.touches[0] || e);
    }, { passive: false });
  },

  getCanvasPos(e) {
    const rect = Canvas.uiCanvas.getBoundingClientRect();
    const scaleX = Canvas.width / rect.width;
    const scaleY = Canvas.height / rect.height;
    const clientX = e.clientX !== undefined ? e.clientX : e.pageX;
    const clientY = e.clientY !== undefined ? e.clientY : e.pageY;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  },

  handleEvent(e) {
    const pos = this.getCanvasPos(e);
    // Iterate in reverse order (last registered = topmost)
    for (let i = this.handlers.length - 1; i >= 0; i--) {
      const h = this.handlers[i];
      if (pos.x >= h.rect.x && pos.x <= h.rect.x + h.rect.w &&
          pos.y >= h.rect.y && pos.y <= h.rect.y + h.rect.h) {
        h.callback(pos);
        return;
      }
    }
  },

  // Register a hit region; returns handler ID for removal
  register(rect, callback) {
    const id = this.nextHandlerId++;
    this.handlers.push({ rect, callback, id });
    return id;
  },

  // Remove all handlers (call between scene transitions)
  clearAll() {
    this.handlers = [];
  },

  // Remove a specific handler
  remove(id) {
    this.handlers = this.handlers.filter(h => h.id !== id);
  },
};
