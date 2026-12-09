import { CELL } from '../simulator/grid.js';
import * as CFG from '../simulator/config.js';

export const STATE = { WAITING: 'esperando', EVACUATING: 'evacuando', EVACUATED: 'evacuado' };

export class Person {
  constructor(id, cellX, cellY, speedCellsPerSecond, reactionTime) {
    this.id = id;
    this.startX = cellX; this.startY = cellY;
    this.cellX = cellX; this.cellY = cellY;
    this.toX = cellX; this.toY = cellY;
    this.t = 0;
    this.moving = false;
    this.segmentLength = 1;
    this.speed = speedCellsPerSecond;
    this.reactionTime = reactionTime;
    this.state = STATE.WAITING;
    this.path = null; this.pathIndex = 0; this.exitId = null;
    this.distance = 0;
    this.waitTime = 0; this.lastPlanTime = -Infinity;
    this.evacuatedAt = null;
  }

  get drawX() { return this.cellX + 0.5 + (this.moving ? (this.toX - this.cellX) * this.t : 0); }
  get drawY() { return this.cellY + 0.5 + (this.moving ? (this.toY - this.cellY) * this.t : 0); }

  update(world, dt) {
    if (this.state === STATE.EVACUATED) return;
    if (this.state === STATE.WAITING) {
      if (world.time < this.reactionTime) return;
      this.state = STATE.EVACUATING;
      world.chooseExit(this);
    }
    let budget = this.speed * dt;
    while (budget > 1e-9) {
      if (!this.moving && !this.tryStartMove(world, dt)) return;
      const progress = Math.min(budget, (1 - this.t) * this.segmentLength);
      this.t += progress / this.segmentLength;
      this.distance += progress;
      budget -= progress;
      if (this.t >= 1 - 1e-9) {
        this.arrive(world);
        if (this.state === STATE.EVACUATED) return;
      }
    }
  }

  tryStartMove(world, dt) {
    if (!this.path || this.pathIndex >= this.path.length) {
      if (world.time - this.lastPlanTime >= CFG.RETRY_NO_PATH) world.chooseExit(this);
      return false;
    }
    const next = this.path[this.pathIndex];
    if (!world.canStep(this.cellX, this.cellY, next.x, next.y)) {
      world.replan(this, 'bloqueada');
      return false;
    }
    if (world.isFull(next.x, next.y) && this.waitTime < CFG.FORCE_PASS_TIME) {
      if (this.waitTime === 0) world.stats.congestionEvents++;
      this.waitTime += dt;
      world.addHeat(next.x, next.y, dt);
      if (this.waitTime >= CFG.WAIT_BEFORE_REPLAN && world.time - this.lastPlanTime >= CFG.REPLAN_COOLDOWN)
        world.replan(this, 'congestión');
      return false;
    }
    this.waitTime = 0;
    world.reserve(next.x, next.y);
    this.toX = next.x; this.toY = next.y;
    this.segmentLength = (next.x !== this.cellX && next.y !== this.cellY) ? Math.SQRT2 : 1;
    this.t = 0; this.moving = true;
    return true;
  }

  arrive(world) {
    world.release(this.cellX, this.cellY);
    this.cellX = this.toX; this.cellY = this.toY;
    this.moving = false; this.t = 0; this.pathIndex++;
    if (world.grid.getCell(this.cellX, this.cellY) === CELL.EXIT) {
      world.release(this.cellX, this.cellY);
      world.evacuate(this);
    }
  }
}
