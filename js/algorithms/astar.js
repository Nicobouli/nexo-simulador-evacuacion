import { PriorityQueue } from './priorityQueue.js';

const SQRT2 = Math.SQRT2;
const DIRECTIONS = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];

export function astar(grid, start, goals, options = {}) {
  const { cols, rows } = grid;
  const heuristicWeight = options.heuristicWeight ?? 1;
  const extraCost = options.extraCost;
  const goalSet = new Set(goals.map(g => g.y * cols + g.x));

  const heuristic = (x, y) => {
    let best = Infinity;
    for (const g of goals) {
      const dx = Math.abs(x - g.x), dy = Math.abs(y - g.y);
      best = Math.min(best, dx + dy + (SQRT2 - 2) * Math.min(dx, dy));
    }
    return best * heuristicWeight;
  };

  const gCost = new Float32Array(cols * rows).fill(Infinity);
  const parent = new Int32Array(cols * rows).fill(-1);
  const closed = new Uint8Array(cols * rows);
  const open = new PriorityQueue();
  const startIndex = start.y * cols + start.x;
  gCost[startIndex] = 0;
  open.push(startIndex, heuristic(start.x, start.y));
  let explored = 0;

  while (open.size > 0) {
    const current = open.pop();
    if (closed[current]) continue;
    closed[current] = 1;
    explored++;

    if (goalSet.has(current)) {
      const path = [];
      for (let i = current; i !== -1; i = parent[i]) path.push({ x: i % cols, y: (i / cols) | 0 });
      return { path: path.reverse(), cost: gCost[current], explored };
    }

    const cx = current % cols, cy = (current / cols) | 0;
    for (const [dx, dy] of DIRECTIONS) {
      const nx = cx + dx, ny = cy + dy;
      if (!grid.isWalkable(nx, ny)) continue;
      const diagonal = dx !== 0 && dy !== 0;
      if (diagonal && (!grid.isWalkable(cx + dx, cy) || !grid.isWalkable(cx, cy + dy))) continue;
      const next = ny * cols + nx;
      if (closed[next]) continue;
      const newCost = gCost[current] + (diagonal ? SQRT2 : 1) + (extraCost ? extraCost(nx, ny) : 0);
      if (newCost < gCost[next]) {
        gCost[next] = newCost;
        parent[next] = current;
        open.push(next, newCost + heuristic(nx, ny));
      }
    }
  }
  return { path: null, cost: Infinity, explored };
}
