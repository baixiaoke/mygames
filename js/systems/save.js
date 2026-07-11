// systems/save.js — localStorage serialize/deserialize
const Save = {
  autosaveTimer: 0,

  save(gameState) {
    gameState.saveTimestamp = Date.now();
    gameState.version = CONFIG.SAVE_VERSION;
    try {
      // Don't store live entity references - only IDs and counts
      const saveData = Save.serialize(gameState);
      localStorage.setItem(CONFIG.SAVE_KEY, JSON.stringify(saveData));
      return true;
    } catch (e) {
      console.warn('Save failed:', e);
      return false;
    }
  },

  load() {
    try {
      const raw = localStorage.getItem(CONFIG.SAVE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data.version || data.version !== CONFIG.SAVE_VERSION) return null;
      return Save.deserialize(data);
    } catch (e) {
      console.warn('Load failed:', e);
      return null;
    }
  },

  reset() {
    localStorage.removeItem(CONFIG.SAVE_KEY);
  },

  hasSave() {
    return localStorage.getItem(CONFIG.SAVE_KEY) !== null;
  },

  // Convert live state to storable format
  serialize(gameState) {
    return {
      version: CONFIG.SAVE_VERSION,
      coins: gameState.coins,
      reputation: gameState.reputation,
      currentEra: gameState.currentEra,
      totalCustomersServed: gameState.totalCustomersServed,
      totalSales: gameState.totalSales,
      currentDay: gameState.currentDay,
      store: {
        cols: gameState.store.cols,
        rows: gameState.store.rows,
        counterCol: gameState.store.counterCol,
        counterRow: gameState.store.counterRow,
        doorCol: gameState.store.doorCol,
        doorRow: gameState.store.doorRow,
        decorations: gameState.store.decorations || [],
        shelves: gameState.store.shelves.map(s => ({
          col: s.col,
          row: s.row,
          capacity: s.capacity,
          items: [...s.items],
        })),
      },
      inventory: { ...gameState.inventory },
      upgrades: { ...gameState.upgrades },
      collection: gameState.collection || [],
      stats: { ...gameState.stats },
      settings: { ...gameState.settings },
      saveTimestamp: Date.now(),
    };
  },

  // Convert stored data back to live state
  deserialize(data) {
    return {
      coins: data.coins,
      reputation: data.reputation,
      currentEra: data.currentEra,
      totalCustomersServed: data.totalCustomersServed,
      totalSales: data.totalSales,
      currentDay: data.currentDay,
      store: {
        cols: data.store.cols,
        rows: data.store.rows,
        counterCol: data.store.counterCol,
        counterRow: data.store.counterRow,
        doorCol: data.store.doorCol,
        doorRow: data.store.doorRow,
        decorations: data.store.decorations || [],
        shelves: data.store.shelves,
      },
      inventory: data.inventory || {},
      upgrades: data.upgrades || {},
      collection: data.collection || [],
      stats: data.stats || { totalCoinsEarned: 0, totalCoinsSpent: 0, customersLost: 0 },
      settings: data.settings || { soundEnabled: true },
      saveTimestamp: data.saveTimestamp || null,
    };
  },

  tick(dt, gameState) {
    this.autosaveTimer += dt;
    if (this.autosaveTimer >= CONFIG.SAVE_INTERVAL) {
      this.autosaveTimer = 0;
      this.save(gameState);
    }
  },
};
