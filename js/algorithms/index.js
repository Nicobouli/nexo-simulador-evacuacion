import { astar } from './astar.js';
import { dijkstra } from './dijkstra.js';
import { bfs } from './bfs.js';

export const ALGORITHMS = {
  astar:    { label: 'A*',       fn: astar },
  dijkstra: { label: 'Dijkstra', fn: dijkstra },
  bfs:      { label: 'BFS',      fn: bfs }
};
