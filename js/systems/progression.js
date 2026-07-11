// systems/progression.js — Era unlocks, milestone checks, reputation
const Progression = {
  // Check if the next era should unlock
  checkEraUnlock(gameState) {
    const nextEra = gameState.currentEra + 1;
    if (nextEra >= ERA_DATA.length) return null; // Max era reached

    const eraReq = ERA_DATA[nextEra];
    if (gameState.coins >= eraReq.unlockCost &&
        gameState.reputation >= eraReq.unlockReputation &&
        gameState.totalCustomersServed >= eraReq.unlockCustomersServed) {
      return nextEra;
    }
    return null;
  },

  // Unlock a new era
  unlockEra(gameState, eraId) {
    gameState.currentEra = eraId;
    gameState.currentDay += 30; // Advance time

    // Unlock collector customer type at era 1
    if (eraId >= 1) {
      const collector = CUSTOMER_TYPES.find(ct => ct.type === 'collector');
      if (collector) collector.weight = 8;
    }

    return ERA_DATA[eraId];
  },

  // Get era progress percentages for display
  getEraProgress(gameState) {
    const nextEra = gameState.currentEra + 1;
    if (nextEra >= ERA_DATA.length) return { done: true };

    const req = ERA_DATA[nextEra];
    return {
      done: false,
      coins: Math.min(1, gameState.coins / req.unlockCost),
      reputation: Math.min(1, gameState.reputation / req.unlockReputation),
      customersServed: Math.min(1, gameState.totalCustomersServed / req.unlockCustomersServed),
    };
  },
};
