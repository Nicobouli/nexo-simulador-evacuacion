const SQRT2 = Math.SQRT2;
const DIRECTIONS = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];

export function bfs(grid, start, goals) {
  const { cols, rows } = grid;
  const goalSet = new Set(goals.map(g => g.y * cols + g.x));
  const parent = new Int32Array(cols * rows).fill(-1);
  const visited = new Uint8Array(cols * rows);
  const startIndex = start.y * cols + start.x;
  const queue = [startIndex];
  visited[startIndex] = 1;
  let head = 0, explored = 0;

  while (head < queue.length) {
    const current = queue[head++];
    explored++;
    if (goalSet.has(current)) {
      const path = [];
      for (let i = current; i !== -1; i = parent[i]) path.push({ x: i % cols, y: (i / cols) | 0 });
      path.reverse();
      let cost = 0;
      for (let i = 1; i < path.length; i++) cost += (path[i].x !== path[i-1].x && path[i].y !== path[i-1].y) ? SQRT2 : 1;
      return { path, cost, explored };
    }
    const cx = current % cols, cy = (current / cols) | 0;
    for (const [dx, dy] of DIRECTIONS) {
      const nx = cx + dx, ny = cy + dy;
      if (!grid.isWalkable(nx, ny)) continue;
      if (dx !== 0 && dy !== 0 && (!grid.isWalkable(cx + dx, cy) || !grid.isWalkable(cx, cy + dy))) continue;
      const next = ny * cols + nx;
      if (visited[next]) continue;
      visited[next] = 1; parent[next] = current; queue.push(next);
    }
  }
  return { path: null, cost: Infinity, explored };
}
