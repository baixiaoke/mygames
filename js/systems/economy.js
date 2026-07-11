// systems/economy.js — Buy stock, process sales, coin transactions
const Economy = {
  // Buy stock items into inventory
  buyStock(gameState, itemId, quantity) {
    const item = ITEM_DATA.find(it => it.id === itemId);
    if (!item) return { success: false, reason: 'item_not_found' };

    const prices = getItemPrices(item, gameState.currentEra);
    const totalCost = prices.buy * quantity;

    if (gameState.coins < totalCost) {
      return { success: false, reason: 'insufficient_coins' };
    }

    gameState.coins -= totalCost;
    gameState.stats.totalCoinsSpent += totalCost;

    if (!gameState.inventory[itemId]) {
      gameState.inventory[itemId] = 0;
    }
    gameState.inventory[itemId] += quantity;

    return { success: true, cost: totalCost };
  },

  // Place item from inventory onto a shelf
  placeOnShelf(gameState, shelf, itemId) {
    if (!gameState.inventory[itemId] || gameState.inventory[itemId] <= 0) {
      return { success: false, reason: 'no_inventory' };
    }
    if (!shelf.hasEmptySlot()) {
      return { success: false, reason: 'shelf_full' };
    }

    gameState.inventory[itemId]--;
    shelf.placeItem(itemId);
    return { success: true };
  },

  // Process a completed customer sale
  processSale(gameState, customer) {
    const totalBill = customer.totalBill || 0;
    if (totalBill <= 0) return { coins: 0, tip: 0, rep: 0 };

    let tip = 0;
    const tipChance = CONFIG.TIP_CHANCE_BASE +
      (gameState.upgrades.tip_chance || 0) * 0.03;

    if (Math.random() < tipChance * customer.type.tipChanceMultiplier) {
      tip = Math.round(totalBill * CONFIG.TIP_MULTIPLIER);
    }

    const rep = CONFIG.REPUTATION_PER_SALE * customer.basket.length;

    gameState.coins += totalBill + tip;
    gameState.reputation += rep;
    gameState.totalSales += totalBill;
    gameState.totalCustomersServed++;
    gameState.stats.totalCoinsEarned += totalBill + tip;

    return { coins: totalBill, tip, rep };
  },

  // Check if player can afford upgrade
  canAffordUpgrade(gameState, upgradeId) {
    const upgrade = UPGRADE_DATA.find(u => u.id === upgradeId);
    if (!upgrade) return false;
    const currentLevel = gameState.upgrades[upgradeId] || 0;
    if (currentLevel >= upgrade.maxLevel) return false;
    if (gameState.currentEra < upgrade.eraRequired) return false;
    const cost = getUpgradeCost(upgrade, currentLevel);
    return gameState.coins >= cost;
  },

  // Purchase upgrade
  purchaseUpgrade(gameState, upgradeId) {
    const upgrade = UPGRADE_DATA.find(u => u.id === upgradeId);
    if (!upgrade) return { success: false, reason: 'not_found' };

    const currentLevel = gameState.upgrades[upgradeId] || 0;
    if (currentLevel >= upgrade.maxLevel) {
      return { success: false, reason: 'max_level' };
    }
    if (gameState.currentEra < upgrade.eraRequired) {
      return { success: false, reason: 'era_locked' };
    }

    const cost = getUpgradeCost(upgrade, currentLevel);
    if (gameState.coins < cost) {
      return { success: false, reason: 'insufficient_coins' };
    }

    gameState.coins -= cost;
    gameState.stats.totalCoinsSpent += cost;
    gameState.upgrades[upgradeId] = currentLevel + 1;

    // Apply upgrade effects
    ApplyUpgradeEffects(gameState, upgrade);

    return { success: true, cost, newLevel: currentLevel + 1 };
  },
};

function ApplyUpgradeEffects(gameState, upgrade) {
  const level = gameState.upgrades[upgrade.id];
  const val = upgrade.effect.valuePerLevel * level;

  switch (upgrade.effect.type) {
    case 'shelfCapacity': {
      const newCap = CONFIG.SHELF_CAPACITY_DEFAULT + val;
      gameState.store.shelves.forEach(s => {
        // Update the actual shelf entities
        // We'll rebuild shelves from state next time store is constructed
      });
      break;
    }
    case 'storeRows':
      gameState.store.rows += val;
      break;
    case 'storeCols':
      gameState.store.cols += val;
      break;
    // checkoutSpeed and patience and tipChance are read from upgrades dict directly
  }
}
