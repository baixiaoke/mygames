// entities/shelf.js — Shelf entity: position, capacity, slots, rendering
class Shelf {
  constructor(col, row) {
    this.col = col;
    this.row = row;
    this.capacity = CONFIG.SHELF_CAPACITY_DEFAULT;
    this.items = new Array(this.capacity).fill(null); // item IDs or null
  }

  getCapacity() {
    return this.capacity;
  }

  setCapacity(newCap) {
    this.capacity = newCap;
    // Resize items array
    const newItems = new Array(newCap).fill(null);
    for (let i = 0; i < Math.min(this.items.length, newCap); i++) {
      newItems[i] = this.items[i];
    }
    this.items = newItems;
  }

  hasEmptySlot() {
    return this.items.some(item => item === null);
  }

  getOccupiedSlots() {
    return this.items.filter(item => item !== null);
  }

  getEmptySlotCount() {
    return this.items.filter(item => item === null).length;
  }

  // Place an item ID in the first empty slot; returns slot index or -1
  placeItem(itemId) {
    for (let i = 0; i < this.items.length; i++) {
      if (this.items[i] === null) {
        this.items[i] = itemId;
        return i;
      }
    }
    return -1;
  }

  // Remove and return item ID from a slot
  removeItem(slotIndex) {
    if (slotIndex < 0 || slotIndex >= this.items.length) return null;
    const item = this.items[slotIndex];
    this.items[slotIndex] = null;
    return item;
  }

  // Find first occupied slot containing itemId, return its index
  findItem(itemId) {
    for (let i = 0; i < this.items.length; i++) {
      if (this.items[i] === itemId) return i;
    }
    return -1;
  }

  // Pick an item for a customer based on tags (prefer matching tags)
  pickItemForCustomer(preferredTags) {
    const occupied = [];
    for (let i = 0; i < this.items.length; i++) {
      if (this.items[i] !== null) {
        occupied.push({ slot: i, itemId: this.items[i] });
      }
    }
    if (occupied.length === 0) return null;

    // Higher weight for matching tags
    const weighted = occupied.map(o => {
      const item = ITEM_DATA.find(it => it.id === o.itemId);
      if (!item) return { ...o, weight: 1 };
      const matchCount = item.tags.filter(t => preferredTags.includes(t)).length;
      return { ...o, weight: 1 + matchCount * 3 };
    });

    const totalWeight = weighted.reduce((s, o) => s + o.weight, 0);
    let roll = Math.random() * totalWeight;
    for (const o of weighted) {
      roll -= o.weight;
      if (roll <= 0) return o;
    }
    return weighted[weighted.length - 1];
  }

  render(ctx, eraColors) {
    const tile = CONFIG.TILE_SIZE;
    const pos = {
      x: this.col * tile,
      y: this.row * tile + CONFIG.STORE_OFFSET_Y,
    };

    // Shelf body
    Canvas.pixelRect(ctx, pos.x + 2, pos.y + 4, tile - 4, tile - 4, eraColors.shelf);
    Canvas.pixelRect(ctx, pos.x + 2, pos.y + 4, tile - 4, 4, '#5a3a1a'); // top edge
    Canvas.pixelRect(ctx, pos.x + 2, pos.y + tile / 2, tile - 4, 2, '#5a3a1a'); // middle shelf line

    // Draw items on shelf slots
    const slotWidth = (tile - 10) / Math.max(this.capacity, 1);
    for (let i = 0; i < this.items.length; i++) {
      if (this.items[i] !== null) {
        const item = ITEM_DATA.find(it => it.id === this.items[i]);
        const sx = pos.x + 5 + i * slotWidth;
        const sy = pos.y + 8 + (i < this.capacity / 2 ? 0 : tile / 2 - 8);
        const sw = slotWidth - 2;
        const sh = tile / 2 - 14;

        // Item color based on tags
        let itemColor = '#e74c3c';
        if (item && item.tags.includes('candy')) itemColor = '#f39c12';
        else if (item && item.tags.includes('drink')) itemColor = '#3498db';
        else if (item && item.tags.includes('toy')) itemColor = '#2ecc71';
        else if (item && item.tags.includes('stationery')) itemColor = '#9b59b6';
        else if (item && item.tags.includes('luxury')) itemColor = '#e67e22';
        else if (item && item.tags.includes('daily')) itemColor = '#1abc9c';

        Canvas.pixelRect(ctx, sx, sy, sw, sh, itemColor);
        Canvas.pixelStroke(ctx, sx, sy, sw, sh, '#333', 1);
      }
    }
  }
}
