import { CELL } from '../simulator/grid.js';

export function findGroups(grid, type) {
  const { cols, rows } = grid;
  const seen = new Uint8Array(cols * rows);
  const groups = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (grid.getCell(x, y) !== type || seen[y * cols + x]) continue;
      const cells = [], stack = [{ x, y }];
      seen[y * cols + x] = 1;
      while (stack.length) {
        const c = stack.pop();
        cells.push(c);
        for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const nx = c.x + dx, ny = c.y + dy;
          if (grid.inBounds(nx, ny) && grid.getCell(nx, ny) === type && !seen[ny * cols + nx]) {
            seen[ny * cols + nx] = 1; stack.push({ x: nx, y: ny });
          }
        }
      }
      groups.push({ cells });
    }
  }
  return groups;
}

export const findExits = grid => findGroups(grid, CELL.EXIT);
