import { astar } from './astar.js';

export function dijkstra(grid, start, goals, options = {}) {
  return astar(grid, start, goals, { ...options, heuristicWeight: 0 });
}
