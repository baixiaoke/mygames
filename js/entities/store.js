// entities/store.js — Grid system, walkability, store layout
class Store {
  constructor(state) {
    this.state = state;
    this.cols = state.store.cols;
    this.rows = state.store.rows;
    this.counterCol = state.store.counterCol;
    this.counterRow = state.store.counterRow;
    this.doorCol = state.store.doorCol;
    this.doorRow = state.store.doorRow;
    this.shelves = [];
    this.decorations = state.store.decorations || [];
  }

  // Grid cell types: 0=floor, 1=wall, 2=shelf, 3=counter, 4=door
  getCellType(col, row) {
    if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) return 1; // out of bounds = wall
    if (row === 0 && col === this.doorCol) return 4; // door
    if (row === this.counterRow && col >= this.counterCol - 1 && col <= this.counterCol + 1) return 3; // counter (3 wide)
    // Check shelves
    for (const shelf of this.shelves) {
      if (shelf.col === col && shelf.row === row) return 2;
    }
    return 0; // floor
  }

  isWalkable(col, row) {
    const type = this.getCellType(col, row);
    return type === 0 || type === 4; // floor and door are walkable
  }

  // Pixel coordinates for a grid cell center
  gridToPixel(col, row) {
    const tile = CONFIG.TILE_SIZE;
    return {
      x: col * tile + tile / 2,
      y: row * tile + tile / 2 + CONFIG.STORE_OFFSET_Y,
    };
  }

  gridToPixelTopLeft(col, row) {
    const tile = CONFIG.TILE_SIZE;
    return {
      x: col * tile,
      y: row * tile + CONFIG.STORE_OFFSET_Y,
    };
  }

  pixelToGrid(px, py) {
    const tile = CONFIG.TILE_SIZE;
    return {
      col: Math.floor(px / tile),
      row: Math.floor((py - CONFIG.STORE_OFFSET_Y) / tile),
    };
  }

  addShelf(col, row) {
    const shelf = new Shelf(col, row);
    this.shelves.push(shelf);
    return shelf;
  }

  getShelfAt(col, row) {
    return this.shelves.find(s => s.col === col && s.row === row);
  }

  // Get random walkable floor cell
  getRandomFloorCell() {
    const floorCells = [];
    for (let r = 1; r < this.rows; r++) { // skip row 0 (door wall)
      for (let c = 0; c < this.cols; c++) {
        if (this.isWalkable(c, r)) floorCells.push({ col: c, row: r });
      }
    }
    if (floorCells.length === 0) return { col: this.doorCol, row: 1 };
    return floorCells[Math.floor(Math.random() * floorCells.length)];
  }

  // Find a path from one grid cell to another (simple BFS for small grids)
  findPath(fromCol, fromRow, toCol, toRow) {
    // Simple BFS since grid is small (< 15x15)
    const visited = new Set();
    const queue = [{ col: fromCol, row: fromRow, path: [] }];
    visited.add(`${fromCol},${fromRow}`);

    const dirs = [
      { dc: 0, dr: -1 }, { dc: 0, dr: 1 },
      { dc: -1, dr: 0 }, { dc: 1, dr: 0 },
    ];

    while (queue.length > 0) {
      const { col, row, path } = queue.shift();
      if (col === toCol && row === toRow) return path;

      for (const d of dirs) {
        const nc = col + d.dc;
        const nr = row + d.dr;
        const key = `${nc},${nr}`;
        if (!visited.has(key) && this.isWalkable(nc, nr)) {
          visited.add(key);
          queue.push({ col: nc, row: nr, path: [...path, { col: nc, row: nr }] });
        }
      }
    }
    return []; // No path found
  }

  render(ctx, eraColors) {
    const tile = CONFIG.TILE_SIZE;
    const offsetY = CONFIG.STORE_OFFSET_Y;

    // Draw floor
    Canvas.pixelRect(ctx, 0, offsetY, this.cols * tile, this.rows * tile, eraColors.floor);

    // Draw wall border (top row)
    for (let c = 0; c < this.cols; c++) {
      Canvas.pixelRect(ctx, c * tile, offsetY, tile, tile, eraColors.wall);
      // Wall trim line
      Canvas.pixelRect(ctx, c * tile, offsetY + tile - 4, tile, 4, eraColors.wallTrim);
    }

    // Draw door
    const doorPos = this.gridToPixelTopLeft(this.doorCol, this.doorRow);
    Canvas.pixelRect(ctx, doorPos.x + 4, doorPos.y + 4, tile - 8, tile - 4, '#3a2010');
    // "OPEN" sign
    Canvas.pixelRect(ctx, doorPos.x + 10, doorPos.y + 14, tile - 20, 12, '#4caf50');

    // Draw counter
    const counterX = (this.counterCol - 1) * tile;
    const counterY = this.counterRow * tile + offsetY;
    Canvas.pixelRect(ctx, counterX, counterY, tile * 3, tile, eraColors.counter);
    Canvas.pixelRect(ctx, counterX, counterY, tile * 3, 6, '#5a3a1a'); // counter top accent

    // Draw grid lines (subtle)
    ctx.globalAlpha = 0.08;
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        ctx.strokeRect(c * tile, r * tile + offsetY, tile, tile);
      }
    }
    ctx.globalAlpha = 1;

    // Draw shelves
    for (const shelf of this.shelves) {
      shelf.render(ctx, eraColors);
    }

    // Draw decorations
    if (this.decorations.includes('decoration_neon')) {
      const doorTop = this.gridToPixelTopLeft(this.doorCol, this.doorRow);
      Canvas.pixelRect(ctx, doorTop.x - 10, doorTop.y - 20, tile + 20, 20, '#ff00ff');
      Canvas.pixelRect(ctx, doorTop.x - 10, doorTop.y - 22, tile + 20, 4, '#ff69b4');
    }
  }
}
