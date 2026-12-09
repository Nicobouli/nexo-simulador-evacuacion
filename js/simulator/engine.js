import { CELL } from './grid.js';
import { Person, STATE } from '../entities/person.js';
import { findExits } from '../entities/exit.js';
import { ALGORITHMS } from '../algorithms/index.js';
import { mulberry32 } from './rng.js';
import * as CFG from './config.js';

export class Engine {
  constructor(grid) {
    this.grid = grid;
    this.params = { count: 60, seed: 1, congestionWeight: 0.5, speedMultiplier: 1, algorithm: 'astar' };
    this.exitIdOf = new Map();
    this.nextExitId = 0;
    this.spawn();
  }

  get findPath() { return ALGORITHMS[this.params.algorithm].fn; }

  spawn() {
    const { cols, rows } = this.grid;
    this.state = 'idle';
    this.time = 0; this.accumulator = 0; this.tick = 0; this.nextSample = 0.5;
    this.occupancy = new Uint8Array(cols * rows);
    this.heat = new Float32Array(cols * rows);
    this.assigned = new Map();
    this.persons = [];
    this.knownVersion = this.grid.version;
    this.exitIdOf.clear(); this.nextExitId = 0;
    this.refreshExits();
    this.stats = { total: 0, evacuated: 0, finishTime: null, totalDistance: 0, replans: 0,
      replansBlocked: 0, replansCongestion: 0, congestionEvents: 0, pathCalls: 0,
      nodesExplored: 0, calcTimeMs: 0, peakWaiting: 0, timeline: [[0, 0]], usage: {} };

    const outside = this.computeOutside();
    const rng = mulberry32(this.params.seed);
    const used = new Set();
    for (let attempts = 0; this.persons.length < this.params.count && attempts < this.params.count * 60; attempts++) {
      const x = Math.floor(rng() * cols), y = Math.floor(rng() * rows);
      if (this.grid.getCell(x, y) !== CELL.EMPTY || outside[y * cols + x] || used.has(y * cols + x)) continue;
      used.add(y * cols + x);
      const id = this.persons.length;
      const own = mulberry32(this.params.seed * 7919 + id * 104729 + 1);
      const speedMetersPerSecond = 0.9 + own() * 0.8;
      this.persons.push(new Person(id, x, y, speedMetersPerSecond / CFG.CELL_METERS, own() * 3));
      this.reserve(x, y);
    }
    this.stats.total = this.persons.length;
  }

  computeOutside() {
    const { cols, rows } = this.grid;
    const outside = new Uint8Array(cols * rows);
    const stack = [];
    const push = (x, y) => {
      if (!this.grid.inBounds(x, y) || outside[y * cols + x]) return;
      if (!this.grid.isWalkable(x, y) || this.grid.getCell(x, y) === CELL.EXIT) return;
      outside[y * cols + x] = 1; stack.push([x, y]);
    };
    for (let x = 0; x < cols; x++) { push(x, 0); push(x, rows - 1); }
    for (let y = 0; y < rows; y++) { push(0, y); push(cols - 1, y); }
    while (stack.length) {
      const [x, y] = stack.pop();
      push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
    }
    return outside;
  }

  refreshExits() {
    this.exits = findExits(this.grid);
    const { cols } = this.grid;
    for (const exit of this.exits) {
      let id = null;
      for (const c of exit.cells) { const known = this.exitIdOf.get(c.y * cols + c.x); if (known !== undefined) { id = known; break; } }
      if (id === null) id = this.nextExitId++;
      for (const c of exit.cells) this.exitIdOf.set(c.y * cols + c.x, id);
      exit.id = id;
    }
  }

  allExitIds() { return [...new Set(this.exitIdOf.values())].sort((a, b) => a - b); }

  start() {
    if (this.state === 'finished') this.spawn();
    if (this.persons.length === 0) return;
    this.state = 'running';
  }
  pause() { if (this.state === 'running') this.state = 'paused'; }

  update(realDt) {
    if (this.state === 'idle' && this.grid.version !== this.knownVersion) { this.spawn(); return; }
    if (this.state !== 'running') return;
    this.accumulator = Math.min(this.accumulator + realDt * this.params.speedMultiplier, 5);
    while (this.accumulator >= CFG.STEP && this.state === 'running') {
      this.step(CFG.STEP);
      this.accumulator -= CFG.STEP;
    }
  }

  step(dt) {
    if (this.grid.version !== this.knownVersion) this.onGridChanged();
    this.time += dt;
    const n = this.persons.length;
    for (let i = 0; i < n; i++) this.persons[(i + this.tick) % n].update(this, dt);
    this.tick++;
    let waiting = 0;
    for (const p of this.persons) if (p.state === STATE.EVACUATING && p.waitTime > 0) waiting++;
    if (waiting > this.stats.peakWaiting) this.stats.peakWaiting = waiting;
    if (this.time >= this.nextSample) {
      this.stats.timeline.push([+this.time.toFixed(1), this.stats.evacuated]);
      this.nextSample += 0.5;
    }
    if (this.stats.evacuated === n) {
      this.state = 'finished'; this.stats.finishTime = this.time;
      this.stats.timeline.push([+this.time.toFixed(1), n]);
    }
  }

  onGridChanged() {
    this.knownVersion = this.grid.version;
    this.refreshExits();
    for (const p of this.persons) {
      if (p.state !== STATE.EVACUATING || p.moving || !p.path) continue;
      for (let i = p.pathIndex; i < p.path.length; i++) {
        if (!this.grid.isWalkable(p.path[i].x, p.path[i].y)) { this.replan(p, 'bloqueada'); break; }
      }
    }
  }

  capacityAt(x, y) { return this.grid.getCell(x, y) === CELL.DOOR ? CFG.CAPACITY_DOOR : CFG.CAPACITY_CELL; }
  isFull(x, y) { return this.occupancy[y * this.grid.cols + x] >= this.capacityAt(x, y); }
  reserve(x, y) { this.occupancy[y * this.grid.cols + x]++; }
  release(x, y) { this.occupancy[y * this.grid.cols + x]--; }
  addHeat(x, y, seconds) { this.heat[y * this.grid.cols + x] += seconds; }

  canStep(x1, y1, x2, y2) {
    if (!this.grid.isWalkable(x2, y2)) return false;
    if (x1 !== x2 && y1 !== y2) return this.grid.isWalkable(x2, y1) && this.grid.isWalkable(x1, y2);
    return true;
  }

  congestionPenalty = (x, y) => (this.isFull(x, y) ? CFG.CONGESTION_CELL_PENALTY : 0);

  chooseExit(person) {
    this.unassign(person);
    const start = { x: person.cellX, y: person.cellY };
    let best = null;
    for (const exit of this.exits) {
      const t0 = performance.now();
      const result = this.findPath(this.grid, start, exit.cells, { extraCost: this.congestionPenalty });
      this.stats.pathCalls++;
      this.stats.calcTimeMs += performance.now() - t0;
      this.stats.nodesExplored += result.explored;
      if (!result.path) continue;
      const crowding = (this.assigned.get(exit.id) || 0) / exit.cells.length;
      const score = result.cost + this.params.congestionWeight * crowding;
      if (!best || score < best.score) best = { exit, result, score };
    }
    person.lastPlanTime = this.time;
    person.waitTime = 0;
    if (!best) { person.path = null; person.exitId = null; return false; }
    person.path = best.result.path; person.pathIndex = 1; person.exitId = best.exit.id;
    this.assigned.set(best.exit.id, (this.assigned.get(best.exit.id) || 0) + 1);
    return true;
  }

  replan(person, reason) {
    this.stats.replans++;
    if (reason === 'bloqueada') this.stats.replansBlocked++; else this.stats.replansCongestion++;
    this.chooseExit(person);
  }

  unassign(person) {
    if (person.exitId !== null) this.assigned.set(person.exitId, Math.max(0, (this.assigned.get(person.exitId) || 1) - 1));
    person.exitId = null;
  }

  evacuate(person) {
    const usedExit = this.exitIdOf.get(person.cellY * this.grid.cols + person.cellX);
    this.unassign(person);
    person.state = STATE.EVACUATED;
    person.evacuatedAt = this.time;
    this.stats.evacuated++;
    this.stats.totalDistance += person.distance;
    this.stats.usage[usedExit] = (this.stats.usage[usedExit] || 0) + 1;
  }

  trappedCount() { return this.persons.filter(p => p.state === STATE.EVACUATING && !p.path).length; }
}
