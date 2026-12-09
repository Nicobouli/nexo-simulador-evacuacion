import { CELL } from '../simulator/grid.js';

const TOOL_CELL = {
  wall: CELL.WALL,
  door: CELL.DOOR,
  exit: CELL.EXIT,
  obstacle: CELL.OBSTACLE,
  erase: CELL.EMPTY
};

const HINTS = {
  wall: 'Clic o arrastra para dibujar paredes.',
  room: 'Arrastra para marcar un rectángulo; se dibuja su perímetro de paredes.',
  door: 'Coloca puertas sobre las paredes entre habitaciones.',
  exit: 'Coloca salidas de emergencia, normalmente en el borde del edificio.',
  obstacle: 'Coloca obstáculos (muebles, escombros) que bloquean el paso.',
  erase: 'Clic o arrastra para borrar cualquier elemento.'
};

export class Toolbar {
  constructor({ canvas, renderer, grid, history, buttonsContainer, hintElement, onChange }) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.grid = grid;
    this.buttons = [...buttonsContainer.querySelectorAll('button')];
    this.hintElement = hintElement;
    this.history = history;
    this.onChange = onChange;
    this.tool = 'wall';
    this.dragging = false;
    this.lastCell = null;
    this.roomStart = null;
    this.editToggle = document.getElementById('editModeToggle');

    this.buttons.forEach(b => b.addEventListener('click', () => this.select(b.dataset.tool)));
    canvas.addEventListener('pointerdown', e => this.onDown(e));
    canvas.addEventListener('pointermove', e => this.onMove(e));
    canvas.addEventListener('pointerleave', () => {
      if (!this.dragging) this.renderer.preview = null;
    });
    window.addEventListener('pointerup', e => this.onUp(e));
    window.addEventListener('keydown', e => this.onKey(e));
    this.select('wall');
  }

  isEditable() {
    return !this.editToggle || this.editToggle.checked;
  }

  select(tool) {
    this.tool = tool;
    this.buttons.forEach(b => b.classList.toggle('active', b.dataset.tool === tool));
    this.hintElement.textContent = HINTS[tool];
  }

  onKey(e) {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape' && this.dragging && this.tool === 'room') {
      this.dragging = false;
      this.roomStart = null;
      this.renderer.preview = null;
      this.hintElement.textContent = HINTS[this.tool];
      return;
    }
    if (!this.isEditable()) return;
    const tool = ['wall', 'room', 'door', 'exit', 'obstacle', 'erase'][Number(e.key) - 1];
    if (tool) this.select(tool);
  }

  onDown(e) {
    if (e.button !== 0 || !this.isEditable()) return;
    const cell = this.renderer.toCell(e);
    if (!this.grid.inBounds(cell.x, cell.y)) return;

    this.canvas.setPointerCapture(e.pointerId);
    this.history.begin();
    this.dragging = true;

    if (this.tool === 'room') {
      this.roomStart = cell;
      this.renderer.draw({ x1: cell.x, y1: cell.y, x2: cell.x, y2: cell.y });
      return;
    }
    this.paintLine(cell, cell);
    this.lastCell = cell;
  }

  onMove(e) {
    const cell = this.renderer.toCell(e);

    if (!this.dragging) {
      if (this.isEditable() && this.grid.inBounds(cell.x, cell.y)) {
        this.renderer.preview = { x1: cell.x, y1: cell.y, x2: cell.x, y2: cell.y };
      } else {
        this.renderer.preview = null;
      }
      return;
    }

    if (this.tool === 'room' && this.roomStart) {
      const w = Math.abs(cell.x - this.roomStart.x) + 1;
      const h = Math.abs(cell.y - this.roomStart.y) + 1;
      this.hintElement.textContent = `Habitación: ${w} × ${h} celdas ${w < 3 || h < 3 ? '(mínimo 3×3)' : '(Esc para cancelar)'}`;
      this.renderer.draw({ x1: this.roomStart.x, y1: this.roomStart.y, x2: cell.x, y2: cell.y });
    } else if (this.lastCell) {
      this.paintLine(this.lastCell, cell);
      this.lastCell = cell;
    }
  }

  onUp(e) {
    if (!this.dragging) return;
    this.dragging = false;
    if (this.tool === 'room' && this.roomStart) {
      this.renderer.preview = null;
      this.buildRoom(this.roomStart, this.renderer.toCell(e));
      this.roomStart = null;
      this.hintElement.textContent = HINTS[this.tool];
      this.changed();
    }
    this.history.commit();
  }

  paintCell(x, y) {
    if (!this.grid.inBounds(x, y)) return;
    this.grid.setCell(x, y, TOOL_CELL[this.tool]);
  }

  paintLine(a, b) {
    let { x, y } = a;
    const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
    const sx = a.x < b.x ? 1 : -1, sy = a.y < b.y ? 1 : -1;
    let err = dx - dy;
    while (true) {
      this.paintCell(x, y);
      if (x === b.x && y === b.y) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x += sx; }
      if (e2 < dx) { err += dx; y += sy; }
    }
    this.changed();
  }

  buildRoom(a, b) {
    const x1 = Math.max(0, Math.min(a.x, b.x)), x2 = Math.min(this.grid.cols - 1, Math.max(a.x, b.x));
    const y1 = Math.max(0, Math.min(a.y, b.y)), y2 = Math.min(this.grid.rows - 1, Math.max(a.y, b.y));
    if (x2 - x1 < 2 || y2 - y1 < 2) return;
    for (let x = x1; x <= x2; x++) {
      this.grid.setCell(x, y1, CELL.WALL);
      this.grid.setCell(x, y2, CELL.WALL);
    }
    for (let y = y1; y <= y2; y++) {
      this.grid.setCell(x1, y, CELL.WALL);
      this.grid.setCell(x2, y, CELL.WALL);
    }
  }

  changed() {
    this.renderer.draw();
    this.onChange();
  }
}
