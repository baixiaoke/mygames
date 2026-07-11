// config.js — Central balance sheet and constants
const CONFIG = {
  // Canvas
  CANVAS_WIDTH: 480,
  CANVAS_HEIGHT: 720,
  TILE_SIZE: 48,
  PIXEL_SCALE: 1,

  // Store grid (in tile units)
  STORE_COLS: 8,
  STORE_ROWS: 10,
  STORE_OFFSET_Y: 80, // top HUD height in logical pixels

  // Economy
  STARTING_COINS: 500,
  SHELF_CAPACITY_DEFAULT: 4,
  CUSTOMER_SPAWN_INTERVAL_MIN: 3000,
  CUSTOMER_SPAWN_INTERVAL_MAX: 8000,
  MAX_ACTIVE_CUSTOMERS: 6,

  // Counter
  COUNTER_CHECKOUT_TIME: 2500, // ms per customer at counter
  COUNTER_QUEUE_OFFSET: 12,    // px between queued customers

  // Reputation & Tips
  REPUTATION_PER_SALE: 1,
  TIP_CHANCE_BASE: 0.05,
  TIP_MULTIPLIER: 0.5,

  // Auto-save interval
  SAVE_INTERVAL: 30000,

  // Save key
  SAVE_KEY: 'timeGroceryStore_save_v1',
  SAVE_VERSION: 1,
};
