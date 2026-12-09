export const CELL = { EMPTY: 0, WALL: 1, DOOR: 2, EXIT: 3, OBSTACLE: 4 };

export class Grid {
  constructor(cols, rows) {
    this.cols = cols;
    this.rows = rows;
    this.cells = new Uint8Array(cols * rows);
    this.version = 0;
  }

  inBounds(x, y) { return x >= 0 && y >= 0 && x < this.cols && y < this.rows; }
  getCell(x, y) { return this.inBounds(x, y) ? this.cells[y * this.cols + x] : CELL.WALL; }
  setCell(x, y, type) {
    if (!this.inBounds(x, y)) return;
    const i = y * this.cols + x;
    if (this.cells[i] !== type) { this.cells[i] = type; this.version++; }
  }

  isWalkable(x, y) {
    const t = this.getCell(x, y);
    return t === CELL.EMPTY || t === CELL.DOOR || t === CELL.EXIT;
  }

  clear() { this.cells.fill(CELL.EMPTY); this.version++; }

  resize(cols, rows) {
    const next = new Uint8Array(cols * rows);
    for (let y = 0; y < Math.min(rows, this.rows); y++)
      for (let x = 0; x < Math.min(cols, this.cols); x++)
        next[y * cols + x] = this.cells[y * this.cols + x];
    this.cols = cols; this.rows = rows; this.cells = next; this.version++;
  }

  count(type) { let n = 0; for (const c of this.cells) if (c === type) n++; return n; }

  toJSON() { return { cols: this.cols, rows: this.rows, cells: Array.from(this.cells) }; }

  loadJSON(data) {
    this.cols = data.cols; this.rows = data.rows;
    this.cells = Uint8Array.from(data.cells);
    this.version++;
  }
}
