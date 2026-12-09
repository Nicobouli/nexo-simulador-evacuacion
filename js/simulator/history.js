export class History {
  constructor(grid, { limit = 100, onRestore = () => {}, onChange = () => {} } = {}) {
    this.grid = grid; this.limit = limit; this.onRestore = onRestore; this.onChange = onChange;
    this.undoStack = []; this.redoStack = []; this.pending = null;
  }

  get canUndo() { return this.undoStack.length > 0; }
  get canRedo() { return this.redoStack.length > 0; }

  snapshot() { return { cols: this.grid.cols, rows: this.grid.rows, cells: this.grid.cells.slice() }; }

  begin() { if (!this.pending) this.pending = { snap: this.snapshot(), version: this.grid.version }; }

  commit() {
    if (!this.pending) return;
    if (this.grid.version !== this.pending.version) {
      this.undoStack.push(this.pending.snap);
      if (this.undoStack.length > this.limit) this.undoStack.shift();
      this.redoStack.length = 0;
      this.onChange();
    }
    this.pending = null;
  }

  restore(snap) {
    const sizeChanged = snap.cols !== this.grid.cols || snap.rows !== this.grid.rows;
    this.grid.cols = snap.cols; this.grid.rows = snap.rows;
    this.grid.cells = snap.cells.slice(); this.grid.version++;
    return sizeChanged;
  }

  undo() {
    if (!this.canUndo) return;
    this.redoStack.push(this.snapshot());
    this.onRestore(this.restore(this.undoStack.pop()));
    this.onChange();
  }

  redo() {
    if (!this.canRedo) return;
    this.undoStack.push(this.snapshot());
    this.onRestore(this.restore(this.redoStack.pop()));
    this.onChange();
  }
}
