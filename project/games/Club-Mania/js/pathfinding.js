import { CONFIG } from './config.js';

export class Pathfinder {
  constructor(gridSize = CONFIG.GRID_SIZE) {
    this.size = gridSize;
    this.grid = Array.from({ length: gridSize }, () => Array(gridSize).fill(0));
    this.revision = 0;
    this.reachableFromEntrance = new Set();
  }

  rebuildGrid(placedItems) {
    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        this.grid[y][x] = 0;
      }
    }
    for (const item of placedItems) {
      if (item.isFloor) continue;
      for (let dx = 0; dx < item.w; dx++) {
        for (let dy = 0; dy < item.h; dy++) {
          const tx = item.gx + dx;
          const ty = item.gy + dy;
          if (this.inBounds(tx, ty)) {
            this.grid[ty][tx] = 1;
          }
        }
      }
    }
    this.grid[CONFIG.ENTRANCE_TILE.gy][CONFIG.ENTRANCE_TILE.gx] = 0;
    this.revision += 1;
    this._rebuildReachability();
  }

  _key(x, y) {
    return y * this.size + x;
  }

  _rebuildReachability() {
    this.reachableFromEntrance.clear();
    const sx = CONFIG.ENTRANCE_TILE.gx;
    const sy = CONFIG.ENTRANCE_TILE.gy;
    if (!this.isWalkable(sx, sy)) return;

    const queue = [{ x: sx, y: sy }];
    this.reachableFromEntrance.add(this._key(sx, sy));
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

    while (queue.length > 0) {
      const cur = queue.shift();
      for (const [dx, dy] of dirs) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        if (!this.isWalkable(nx, ny)) continue;
        const k = this._key(nx, ny);
        if (!this.reachableFromEntrance.has(k)) {
          this.reachableFromEntrance.add(k);
          queue.push({ x: nx, y: ny });
        }
      }
    }
  }

  isConnectedToEntrance(x, y) {
    return this.inBounds(x, y) && this.reachableFromEntrance.has(this._key(x, y));
  }

  inBounds(x, y) {
    return x >= 0 && y >= 0 && x < this.size && y < this.size;
  }

  isWalkable(x, y) {
    return this.inBounds(x, y) && this.grid[y][x] === 0;
  }

  findNearestWalkableTile(gx, gy, requireConnected = true) {
    const sx = Math.max(0, Math.min(this.size - 1, Math.round(gx)));
    const sy = Math.max(0, Math.min(this.size - 1, Math.round(gy)));
    const visited = new Set([this._key(sx, sy)]);
    const queue = [{ x: sx, y: sy }];
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

    while (queue.length > 0) {
      const cur = queue.shift();
      if (this.isWalkable(cur.x, cur.y)) {
        if (!requireConnected || this.isConnectedToEntrance(cur.x, cur.y)) {
          return { x: cur.x, y: cur.y };
        }
      }
      for (const [dx, dy] of dirs) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        if (!this.inBounds(nx, ny)) continue;
        const k = this._key(nx, ny);
        if (!visited.has(k)) {
          visited.add(k);
          queue.push({ x: nx, y: ny });
        }
      }
    }
    return null;
  }

  getAdjacentWalkableTiles(item, requireConnected = true) {
    const candidates = [];
    for (let dx = -1; dx <= item.w; dx++) {
      for (let dy = -1; dy <= item.h; dy++) {
        if (dx >= 0 && dx < item.w && dy >= 0 && dy < item.h) continue;
        const isEdge = (dx >= 0 && dx < item.w) || (dy >= 0 && dy < item.h);
        if (!isEdge) continue;
        const tx = item.gx + dx;
        const ty = item.gy + dy;
        if (this.isWalkable(tx, ty) && (!requireConnected || this.isConnectedToEntrance(tx, ty))) {
          candidates.push({ x: tx, y: ty });
        }
      }
    }
    return candidates;
  }

  getAdjacentWalkableTile(item, fromX = null, fromY = null) {
    const candidates = this.getAdjacentWalkableTiles(item, true);
    if (!candidates.length) return null;
    if (typeof fromX === 'number' && typeof fromY === 'number') {
      let best = candidates[0];
      let bestDist = Math.abs(best.x - fromX) + Math.abs(best.y - fromY);
      for (let i = 1; i < candidates.length; i++) {
        const d = Math.abs(candidates[i].x - fromX) + Math.abs(candidates[i].y - fromY);
        if (d < bestDist) {
          best = candidates[i];
          bestDist = d;
        }
      }
      return best;
    }
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  findPathResult(startX, startY, goalX, goalY, maxIterations = 200) {
    const sx = Math.round(startX);
    const sy = Math.round(startY);
    let gx = Math.round(goalX);
    let gy = Math.round(goalY);

    if (!this.inBounds(sx, sy) || !this.inBounds(gx, gy)) {
      return { status: 'UNREACHABLE', path: [] };
    }
    if (sx === gx && sy === gy) {
      return this.isWalkable(sx, sy)
        ? { status: 'ARRIVED', path: [] }
        : { status: 'UNREACHABLE', path: [] };
    }

    // If target tile is blocked, pick closest walkable neighbor
    if (!this.isWalkable(gx, gy)) {
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      let found = null;
      let bestD = Infinity;
      for (const [dx, dy] of dirs) {
        const nx = gx + dx;
        const ny = gy + dy;
        if (this.isWalkable(nx, ny)) {
          const d = Math.abs(nx - sx) + Math.abs(ny - sy);
          if (d < bestD) {
            bestD = d;
            found = { x: nx, y: ny };
          }
        }
      }
      if (!found) return { status: 'UNREACHABLE', path: [] };
      gx = found.x;
      gy = found.y;
      if (sx === gx && sy === gy) {
        return { status: 'ARRIVED', path: [] };
      }
    }

    const key = (x, y) => y * this.size + x;
    const open = [{ x: sx, y: sy, g: 0, f: Math.abs(gx - sx) + Math.abs(gy - sy) }];
    const cameFrom = new Map();
    const gScore = new Map([[key(sx, sy), 0]]);
    const closed = new Set();
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

    let iterations = 0;
    while (open.length > 0 && iterations < maxIterations) {
      iterations++;
      let bestIdx = 0;
      for (let i = 1; i < open.length; i++) {
        if (open[i].f < open[bestIdx].f) bestIdx = i;
      }
      const current = open.splice(bestIdx, 1)[0];
      const ck = key(current.x, current.y);
      if (current.x === gx && current.y === gy) {
        const path = [];
        let cur = ck;
        while (cameFrom.has(cur)) {
          const px = cur % this.size;
          const py = Math.floor(cur / this.size);
          path.push({ x: px, y: py });
          cur = cameFrom.get(cur);
        }
        path.reverse();
        return { status: 'FOUND', path };
      }
      closed.add(ck);

      for (const [dx, dy] of dirs) {
        const nx = current.x + dx;
        const ny = current.y + dy;
        if (!this.isWalkable(nx, ny)) continue;
        const nk = key(nx, ny);
        if (closed.has(nk)) continue;

        const tentativeG = current.g + 1;
        const prevG = gScore.get(nk);
        if (prevG === undefined || tentativeG < prevG) {
          cameFrom.set(nk, ck);
          gScore.set(nk, tentativeG);
          const f = tentativeG + Math.abs(gx - nx) + Math.abs(gy - ny);
          const existing = open.find((n) => n.x === nx && n.y === ny);
          if (existing) {
            existing.g = tentativeG;
            existing.f = f;
          } else {
            open.push({ x: nx, y: ny, g: tentativeG, f });
          }
        }
      }
    }

    if (open.length > 0 && iterations >= maxIterations) {
      return { status: 'EXHAUSTED', path: [] };
    }
    return { status: 'UNREACHABLE', path: [] };
  }

  // Compatibility helper
  findPath(startX, startY, goalX, goalY, maxIterations = 200) {
    return this.findPathResult(startX, startY, goalX, goalY, maxIterations).path;
  }
}
