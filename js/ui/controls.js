import { CELL_METERS } from '../simulator/config.js';
import { STATE } from '../entities/person.js';

const STATUS_TEXT = {
  idle: 'Modo: constructor',
  running: 'Simulación en curso',
  paused: 'Simulación en pausa',
  finished: 'Evacuación completa'
};

const PLAY_TEXT = {
  idle: '▶ Iniciar',
  running: '⏸ Pausar',
  paused: '▶ Reanudar',
  finished: '↻ Iniciar de nuevo'
};

const STATUS_ICON = {
  idle: '🛠',
  running: '▶',
  paused: '⏸',
  finished: '✔'
};

export class Controls {
  constructor(engine, renderer) {
    this.engine = engine;
    this.renderer = renderer;
    this.lastRefresh = 0;
    this.lastState = engine.state;
    this.loggedExits = new Set();
    this.lastDoorLogTime = -10;
    this.lastReplanLogged = 0;

    const $ = this.$ = id => document.getElementById(id);
    const clamp = (v, min, max, fallback) =>
      Math.min(max, Math.max(min, Number.isFinite(v) ? v : fallback));

    $('playBtn').addEventListener('click', () =>
      engine.state === 'running' ? engine.pause() : engine.start()
    );
    $('resetBtn').addEventListener('click', () => {
      this.resetEventTracker();
      engine.spawn();
      this.logEvent('Plano reiniciado');
    });
    $('speedSelect').addEventListener('change', e => {
      engine.params.speedMultiplier = Number(e.target.value);
    });
    $('personCount').addEventListener('change', e => {
      engine.params.count = clamp(Math.round(Number(e.target.value)), 1, 300, 60);
      e.target.value = engine.params.count;
      this.resetEventTracker();
      engine.spawn();
    });
    $('seedInput').addEventListener('change', e => {
      engine.params.seed = clamp(Math.round(Number(e.target.value)), 0, 99999, 1);
      e.target.value = engine.params.seed;
      this.resetEventTracker();
      engine.spawn();
    });
    $('kRange').addEventListener('input', e => {
      engine.params.congestionWeight = Number(e.target.value);
      $('kValue').textContent = e.target.value;
    });
    $('algoSelect').addEventListener('change', e => {
      engine.params.algorithm = e.target.value;
      this.resetEventTracker();
      engine.spawn();
    });
    $('viewSelect').addEventListener('change', e => renderer.setMode(e.target.value));
    $('showPaths').addEventListener('change', e => { renderer.showPaths = e.target.checked; });
    $('showHeat').addEventListener('change', e => { renderer.showHeat = e.target.checked; });
    $('showLabels').addEventListener('change', e => { renderer.showLabels = e.target.checked; });
  }

  resetEventTracker() {
    this.loggedExits.clear();
    this.lastDoorLogTime = -10;
    this.lastReplanLogged = 0;
  }

  formatClock(seconds) {
    const sec = Math.max(0, Math.floor(seconds || 0));
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  logEvent(text) {
    const logEl = this.$('eventLog');
    if (!logEl) return;
    const firstText = logEl.firstElementChild?.querySelector('.ev-text')?.textContent;
    if (firstText === text) return;

    const timeStr = this.formatClock(this.engine.time);
    const li = document.createElement('li');
    li.innerHTML = `<span class="dot"></span><span class="ev-time">${timeStr}</span> <span class="ev-text">${text}</span>`;
    logEl.prepend(li);
    while (logEl.children.length > 4) {
      logEl.removeChild(logEl.lastElementChild);
    }
  }

  detectLiveEvents() {
    const { engine, renderer } = this;

    if (engine.state !== this.lastState) {
      if (engine.state === 'running' && this.lastState === 'idle') this.resetEventTracker();
      this.logEvent(STATUS_TEXT[engine.state]);
      this.lastState = engine.state;
    }

    if (engine.state !== 'running') return;

    for (const exit of engine.exits) {
      const count = engine.stats.usage[exit.id] || 0;
      if (count > 0 && !this.loggedExits.has(exit.id)) {
        this.loggedExits.add(exit.id);
        this.logEvent(`Flujo activo en salida S${exit.id + 1}`);
      }
    }

    if (engine.time - this.lastDoorLogTime >= 3.5 && renderer.doorLabels) {
      const doors = renderer.doorLabels();
      const active = engine.persons.filter(p => p.state !== STATE.EVACUATED);
      for (const door of doors) {
        const near = active.filter(p => Math.hypot(p.drawX - door.x, p.drawY - door.y) <= 2.5);
        if (near.length >= 4) {
          this.lastDoorLogTime = engine.time;
          this.logEvent(`Grupo en ${door.text} (${near.length} pers.)`);
          break;
        }
      }
    }

    if (engine.stats.replans - this.lastReplanLogged >= 5) {
      this.lastReplanLogged = engine.stats.replans;
      this.logEvent(`Rutas recalculadas (${engine.stats.replans})`);
    }
  }

  update(now) {
    if (now - this.lastRefresh < 100) return;
    this.lastRefresh = now;

    const { engine, $ } = this;
    const s = engine.stats;
    const evacuated = s.evacuated;
    const total = s.total;
    const pending = total - evacuated;
    const pct = total ? (evacuated / total) * 100 : 0;
    const pendingPct = total ? (pending / total) * 100 : 0;
    const currentSeconds = s.finishTime ?? engine.time;

    $('status').textContent = STATUS_TEXT[engine.state];
    $('status').dataset.state = engine.state;
    const bannerIcon = document.querySelector('.status-icon');
    if (bannerIcon) bannerIcon.textContent = STATUS_ICON[engine.state] || '▶';

    $('playBtn').textContent = PLAY_TEXT[engine.state];
    $('progressFill').style.width = `${pct}%`;
    $('progressText').textContent = `${evacuated} / ${total} evacuadas`;
    $('timeText').textContent = `${engine.time.toFixed(1)} s`;

    $('sTotal').textContent = total;
    $('sEvac').textContent = evacuated;
    $('sPending').textContent = pending;
    if ($('sEvacPct')) $('sEvacPct').textContent = `(${Math.round(pct)}%)`;
    if ($('sPendingPct')) $('sPendingPct').textContent = `(${Math.round(pendingPct)}%)`;

    $('sTime').textContent = `${currentSeconds.toFixed(1)} s`;
    if ($('clockDisplay')) $('clockDisplay').textContent = this.formatClock(currentSeconds);

    $('sDist').textContent = evacuated
      ? `${((s.totalDistance / evacuated) * CELL_METERS).toFixed(1)} m`
      : '—';
    $('sReplans').textContent = `${s.replans} (${s.replansBlocked} bloq / ${s.replansCongestion} cong)`;
    $('sCong').textContent = s.congestionEvents;
    $('sTrapped').textContent = engine.trappedCount();
    $('sNodes').textContent = s.nodesExplored.toLocaleString('es-MX');
    $('sCalc').textContent = `${s.calcTimeMs.toFixed(1)} ms`;
    $('emptyHint').hidden = total > 0;

    const active = new Set(engine.exits.map(e => e.id));
    $('exitUsage').innerHTML =
      engine
        .allExitIds()
        .map(
          id =>
            `<li${active.has(id) ? '' : ' class="blocked"'}>Salida S${id + 1}${
              active.has(id) ? '' : ' (bloqueada)'
            }<b>${s.usage[id] || 0}</b></li>`
        )
        .join('') || '<li>Sin salidas</li>';

    this.detectLiveEvents();
  }
}
