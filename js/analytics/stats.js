import { CELL_METERS } from '../simulator/config.js';
import { ALGORITHMS } from '../algorithms/index.js';

const KEY = 'nexo:comparison';

function timelinePercent(engine, maxPoints = 150) {
  const total = engine.stats.total || 1;
  const points = engine.stats.timeline.map(([t, e]) => [t, +(e / total * 100).toFixed(1)]);
  if (points.length <= maxPoints) return points;
  const step = Math.ceil(points.length / maxPoints);
  const reduced = points.filter((_, i) => i % step === 0);
  const last = points[points.length - 1];
  if (reduced[reduced.length - 1] !== last) reduced.push(last);
  return reduced;
}

export function summarize(engine, label) {
  const s = engine.stats;
  const active = new Set(engine.exits.map(e => e.id));
  return {
    label, algorithm: ALGORITHMS[engine.params.algorithm].label,
    k: engine.params.congestionWeight, seed: engine.params.seed,
    persons: s.total, evacuated: s.evacuated, complete: engine.state === 'finished',
    time: +(s.finishTime ?? engine.time).toFixed(1),
    avgDist: s.evacuated ? +(s.totalDistance / s.evacuated * CELL_METERS).toFixed(1) : 0,
    replans: s.replans, replansBlocked: s.replansBlocked, replansCongestion: s.replansCongestion,
    waits: s.congestionEvents, peakWaiting: s.peakWaiting,
    nodes: s.nodesExplored, calcMs: +s.calcTimeMs.toFixed(1),
    usage: engine.allExitIds().map(id => ({ id, n: s.usage[id] || 0, active: active.has(id) })),
    timeline: timelinePercent(engine)
  };
}

export const ComparisonStore = {
  all() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } },
  add(summary) { const all = this.all(); all.push(summary); localStorage.setItem(KEY, JSON.stringify(all)); },
  remove(index) { const all = this.all(); all.splice(index, 1); localStorage.setItem(KEY, JSON.stringify(all)); },
  clear() { localStorage.removeItem(KEY); }
};

export function benchmarkAlgorithms(engine, repetitions = 3) {
  const { grid, persons, exits } = engine;
  if (!persons.length || !exits.length) return [];
  const results = [];
  for (const [key, { label, fn }] of Object.entries(ALGORITHMS)) {
    let nodes = 0, totalLength = 0, found = 0, bestMs = Infinity;
    for (let rep = 0; rep < repetitions; rep++) {
      let ms = 0; nodes = 0; totalLength = 0; found = 0;
      for (const p of persons) {
        let best = Infinity;
        for (const exit of exits) {
          const t0 = performance.now();
          const r = fn(grid, { x: p.startX, y: p.startY }, exit.cells);
          ms += performance.now() - t0;
          nodes += r.explored;
          if (r.path && r.cost < best) best = r.cost;
        }
        if (best < Infinity) { found++; totalLength += best; }
      }
      bestMs = Math.min(bestMs, ms);
    }
    results.push({ key, label, nodes, ms: bestMs, avgLength: found ? totalLength / found * CELL_METERS : 0, found, total: persons.length });
  }
  return results;
}
