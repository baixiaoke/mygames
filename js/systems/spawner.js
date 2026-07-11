// systems/spawner.js — Customer spawner: timing, type selection, era filter
const Spawner = {
  timer: 0,
  nextSpawn: 0,

  reset() {
    this.timer = 0;
    this.nextSpawn = this.getRandomInterval();
  },

  getRandomInterval() {
    return CONFIG.CUSTOMER_SPAWN_INTERVAL_MIN +
      Math.random() * (CONFIG.CUSTOMER_SPAWN_INTERVAL_MAX - CONFIG.CUSTOMER_SPAWN_INTERVAL_MIN);
  },

  update(dt, gameState, store, activeCustomers) {
    // Don't spawn if max reached
    if (activeCustomers.length >= CONFIG.MAX_ACTIVE_CUSTOMERS) return null;

    this.timer += dt;
    if (this.timer >= this.nextSpawn) {
      this.timer = 0;
      this.nextSpawn = this.getRandomInterval();
      return this.spawnCustomer(gameState, store);
    }
    return null;
  },

  spawnCustomer(gameState, store) {
    const era = gameState.currentEra;
    const type = pickRandomCustomerType(era);
    if (!type) return null;
    return new Customer(type, store, gameState);
  },
};
