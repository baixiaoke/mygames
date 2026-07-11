// entities/customer.js — Customer entity: state machine, pathfinding, behavior
const CUST_STATE = {
  ENTERING: 'entering',
  BROWSING: 'browsing',
  PICKING: 'picking',
  QUEUING: 'queuing',
  PAYING: 'paying',
  LEAVING_PAID: 'leaving_paid',
  LEAVING_ANGRY: 'leaving_angry',
  LEAVING_EMPTY: 'leaving_empty',
};

class Customer {
  constructor(type, store, gameState) {
    this.type = type;
    this.store = store;
    this.gameState = gameState;
    this.state = CUST_STATE.ENTERING;

    // Position (pixel)
    const doorPixel = store.gridToPixel(store.doorCol, store.doorRow);
    this.x = doorPixel.x;
    this.y = doorPixel.y;

    // Movement
    this.path = [];
    this.speed = type.speed;

    // Behavior
    this.patience = type.patience + (gameState.upgrades.customer_patience || 0) * 10000;
    this.patienceTimer = 0;
    this.budget = type.budget[0] + Math.random() * (type.budget[1] - type.budget[0]);
    this.basketSize = type.basketMin + Math.floor(Math.random() * (type.basketMax - type.basketMin + 1));
    this.basket = []; // { itemId, shelf, slot }
    this.spentSoFar = 0;

    // Visual
    this.colors = type.colors;
    this.bobOffset = 0;
    this.bobTimer = Math.random() * Math.PI * 2;
    this.fadeAlpha = 1;

    // Timer for browsing/picking phases
    this.phaseTimer = 0;
    this.phaseDuration = 1000 + Math.random() * 2000;

    // Start entering
    this.targetShelf = null;
    this.setPathToRandomFloor();
  }

  setPathTo(targetCol, targetRow) {
    const myCol = Math.floor(this.x / CONFIG.TILE_SIZE);
    const myRow = Math.floor((this.y - CONFIG.STORE_OFFSET_Y) / CONFIG.TILE_SIZE);
    this.path = this.store.findPath(myCol, myRow, targetCol, targetRow);
  }

  setPathToRandomFloor() {
    const cell = this.store.getRandomFloorCell();
    this.setPathTo(cell.col, cell.row);
  }

  update(dt, activeCustomers) {
    const dtSec = dt / 1000;
    this.bobTimer += dtSec * 3;
    this.bobOffset = Math.sin(this.bobTimer) * 2;

    // Patience always ticks down
    this.patienceTimer += dt;
    if (this.patienceTimer >= this.patience &&
        this.state !== CUST_STATE.PAYING &&
        this.state !== CUST_STATE.LEAVING_PAID &&
        this.state !== CUST_STATE.LEAVING_ANGRY &&
        this.state !== CUST_STATE.LEAVING_EMPTY) {
      this.setState(CUST_STATE.LEAVING_ANGRY);
    }

    switch (this.state) {
      case CUST_STATE.ENTERING:
        this.updateMovement(dtSec);
        if (this.path.length === 0) {
          this.setState(CUST_STATE.BROWSING);
          this.phaseTimer = 0;
          this.phaseDuration = 1500 + Math.random() * 2500;
          // Walk to a random shelf area
          const cell = this.store.getRandomFloorCell();
          this.setPathTo(cell.col, cell.row);
        }
        break;

      case CUST_STATE.BROWSING:
        this.updateMovement(dtSec);
        this.phaseTimer += dt;
        if (this.path.length === 0 && this.phaseTimer >= this.phaseDuration) {
          // Decide: browse more, or go pick something
          if (this.basket.length >= this.basketSize || Math.random() < 0.4) {
            // Go to counter
            this.setState(CUST_STATE.QUEUING);
            this.setPathTo(this.store.counterCol, this.store.counterRow);
          } else {
            // Find a shelf with items matching preferences
            this.tryPickItem();
          }
        }
        break;

      case CUST_STATE.PICKING:
        this.phaseTimer += dt;
        if (this.phaseTimer >= this.phaseDuration && this.targetShelf) {
          this.finishPicking();
          this.phaseTimer = 0;
          this.phaseDuration = 1500 + Math.random() * 2500;
        }
        break;

      case CUST_STATE.QUEUING:
        this.updateMovement(dtSec);
        if (this.path.length === 0) {
          // At counter area, check if we can pay
          const isAtCounter = this.isNearCounter();
          if (isAtCounter) {
            // Check if someone is already paying
            const someonePaying = activeCustomers.some(
              c => c !== this && c.state === CUST_STATE.PAYING
            );
            if (!someonePaying && this.basket.length > 0) {
              this.setState(CUST_STATE.PAYING);
              this.phaseTimer = 0;
              this.phaseDuration = this.getCheckoutTime();
            } else if (this.basket.length === 0) {
              this.setState(CUST_STATE.LEAVING_EMPTY);
            }
            // else: wait in queue
          }
        }
        break;

      case CUST_STATE.PAYING:
        this.phaseTimer += dt;
        if (this.phaseTimer >= this.phaseDuration) {
          this.finishPayment();
        }
        break;

      case CUST_STATE.LEAVING_PAID:
      case CUST_STATE.LEAVING_ANGRY:
      case CUST_STATE.LEAVING_EMPTY:
        this.updateMovement(dtSec);
        this.fadeAlpha -= dtSec * 0.5;
        break;
    }
  }

  updateMovement(dtSec) {
    if (this.path.length > 0) {
      const target = this.path[0];
      const targetPixel = this.store.gridToPixel(target.col, target.row);
      const dx = targetPixel.x - this.x;
      const dy = targetPixel.y - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < 2) {
        this.path.shift();
        if (this.path.length === 0) {
          this.x = targetPixel.x;
          this.y = targetPixel.y;
        }
      } else {
        const moveAmount = this.speed * dtSec;
        this.x += (dx / dist) * moveAmount;
        this.y += (dy / dist) * moveAmount;
      }
    }
  }

  isNearCounter() {
    const counterPixel = this.store.gridToPixel(this.store.counterCol, this.store.counterRow);
    const dist = Math.sqrt(
      (this.x - counterPixel.x) ** 2 + (this.y - counterPixel.y) ** 2
    );
    return dist < CONFIG.TILE_SIZE * 1.5;
  }

  getCheckoutTime() {
    const baseTime = CONFIG.COUNTER_CHECKOUT_TIME;
    const speedBonus = this.gameState.upgrades.faster_checkout || 0;
    return baseTime * (1 - speedBonus * 0.15);
  }

  tryPickItem() {
    // Find shelves with items
    const stockedShelves = this.store.shelves.filter(s => s.getOccupiedSlots().length > 0);
    if (stockedShelves.length === 0) {
      this.setState(CUST_STATE.QUEUING);
      this.setPathTo(this.store.counterCol, this.store.counterRow);
      return;
    }

    // Weight shelves by tag preference match
    const weighted = stockedShelves.map(s => {
      let weight = 1;
      for (const itemId of s.getOccupiedSlots()) {
        const item = ITEM_DATA.find(it => it.id === itemId);
        if (item && item.tags.some(t => this.type.preferredTags.includes(t))) {
          weight += 3;
        }
      }
      return { shelf: s, weight };
    });

    const totalWeight = weighted.reduce((s, w) => s + w.weight, 0);
    let roll = Math.random() * totalWeight;
    for (const w of weighted) {
      roll -= w.weight;
      if (roll <= 0) {
        this.targetShelf = w.shelf;
        break;
      }
    }
    if (!this.targetShelf) this.targetShelf = weighted[weighted.length - 1].shelf;

    // Walk to a cell near the shelf
    const adjCol = Math.max(0, Math.min(this.store.cols - 1, this.targetShelf.col + 1));
    const adjRow = this.targetShelf.row;
    this.setPathTo(adjCol, adjRow);
    this.setState(CUST_STATE.PICKING);
    this.phaseTimer = 0;
    this.phaseDuration = 800 + Math.random() * 1200;
  }

  finishPicking() {
    if (!this.targetShelf) return;
    const occupied = this.targetShelf.getOccupiedSlots();
    if (occupied.length === 0) {
      this.setState(CUST_STATE.BROWSING);
      return;
    }

    // Pick an item
    const picked = this.targetShelf.pickItemForCustomer(this.type.preferredTags);
    if (!picked) return;

    const item = ITEM_DATA.find(it => it.id === picked.itemId);
    if (!item) return;

    const prices = getItemPrices(item, this.gameState.currentEra);
    if (this.spentSoFar + prices.sell > this.budget) {
      // Can't afford more, go to counter
      this.setState(CUST_STATE.QUEUING);
      this.setPathTo(this.store.counterCol, this.store.counterRow);
      return;
    }

    // Take the item
    this.targetShelf.removeItem(picked.slot);
    this.basket.push({ itemId: picked.itemId, sellPrice: prices.sell });
    this.spentSoFar += prices.sell;
    this.targetShelf = null;

    // Browse for next item or head to counter
    if (this.basket.length >= this.basketSize) {
      this.setState(CUST_STATE.QUEUING);
      this.setPathTo(this.store.counterCol, this.store.counterRow);
    } else {
      this.setState(CUST_STATE.BROWSING);
      this.phaseTimer = 0;
      this.phaseDuration = 1000 + Math.random() * 2000;
    }
  }

  finishPayment() {
    // Return total earned from this customer
    this.totalBill = this.basket.reduce((sum, b) => sum + b.sellPrice, 0);
    this.setState(CUST_STATE.LEAVING_PAID);
    // Head to door
    this.setPathTo(this.store.doorCol, this.store.doorRow);
    // Mark as settled (economy.js will read this)
    this._settled = true;
  }

  setState(newState) {
    this.state = newState;
  }

  isDone() {
    return (this.state === CUST_STATE.LEAVING_PAID ||
            this.state === CUST_STATE.LEAVING_ANGRY ||
            this.state === CUST_STATE.LEAVING_EMPTY) &&
            (this.path.length === 0 || this.fadeAlpha <= 0);
  }

  isSettled() {
    // Economy transaction has been processed
    return this._settled || this.state === CUST_STATE.LEAVING_ANGRY || this.state === CUST_STATE.LEAVING_EMPTY;
  }

  render(ctx) {
    if (this.fadeAlpha <= 0) return;
    ctx.globalAlpha = Math.max(0, this.fadeAlpha);

    const scale = 0.6;
    const w = CONFIG.TILE_SIZE * scale;
    const h = CONFIG.TILE_SIZE * scale;

    const cx = Math.round(this.x);
    const cy = Math.round(this.y + this.bobOffset);

    // Shadow
    Canvas.pixelRect(ctx, cx - w / 2, cy + h / 2 - 4, w, 6, 'rgba(0,0,0,0.2)');

    // Body
    Canvas.pixelRect(ctx, cx - w / 3, cy - h / 6, w * 0.66, h * 0.5, this.colors.body);

    // Head
    const headR = w * 0.22;
    Canvas.pixelRect(ctx, cx - headR, cy - h * 0.45, headR * 2, headR * 2, this.colors.head);
    Canvas.pixelRect(ctx, cx - headR + 2, cy - h * 0.45 + 2, 3, 3, '#333'); // left eye
    Canvas.pixelRect(ctx, cx + headR - 5, cy - h * 0.45 + 2, 3, 3, '#333'); // right eye

    // Basket indicator
    if (this.basket.length > 0) {
      const basketColor = '#daa520';
      Canvas.pixelRect(ctx, cx + w / 4, cy - 2, 8, 6, basketColor);
      Canvas.pixelText(ctx, `${this.basket.length}`, cx + w / 4 + 4, cy - 6, 8, '#fff', 'center');
    }

    // State indicators
    if (this.state === CUST_STATE.PAYING) {
      Canvas.pixelText(ctx, '￥', cx, cy - h / 2 - 8, 10, '#f1c40f', 'center');
    } else if (this.state === CUST_STATE.LEAVING_ANGRY) {
      Canvas.pixelText(ctx, '💢', cx, cy - h / 2 - 8, 10, '#e74c3c', 'center');
    } else if (this.state === CUST_STATE.BROWSING) {
      // Thought bubble
      Canvas.pixelRect(ctx, cx + w / 3, cy - h / 2 - 10, 4, 4, '#fff');
    }

    ctx.globalAlpha = 1;
  }
}
