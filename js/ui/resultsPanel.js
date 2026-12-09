import { Charts } from '../analytics/charts.js?v=2';
import { summarize, ComparisonStore, benchmarkAlgorithms } from '../analytics/stats.js';

const escapeHtml = text =>
  String(text).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));

export class ResultsPanel {
  constructor(engine) {
    this.engine = engine;
    this.charts = new Charts();
    this.lastRefresh = 0;
    const $ = this.$ = id => document.getElementById(id);
    this.panel = $('results');

    $('resultsBtn').addEventListener('click', () => {
      if (this.panel.hidden) this.open();
      else this.close();
    });
    $('closeResults').addEventListener('click', () => this.close());
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !this.panel.hidden) this.close();
    });
    $('saveRunBtn').addEventListener('click', () => this.saveRun());
    $('clearRunsBtn').addEventListener('click', () => {
      ComparisonStore.clear();
      this.refresh();
    });
    $('benchBtn').addEventListener('click', () => this.runBenchmark());
    $('compareBody').addEventListener('click', e => {
      const button = e.target.closest('button[data-index]');
      if (button) {
        ComparisonStore.remove(Number(button.dataset.index));
        this.refresh();
      }
    });
  }

  syncTabs(isOpen) {
    const simBtn = this.$('navSimBtn');
    const cfgBtn = this.$('navConfigBtn');
    const repBtn = this.$('resultsBtn');
    const cfgDrawer = this.$('configDrawer');

    if (isOpen) {
      if (cfgDrawer) cfgDrawer.hidden = true;
      simBtn?.classList.remove('active');
      cfgBtn?.classList.remove('active');
      repBtn?.classList.add('active');
    } else {
      repBtn?.classList.remove('active');
      simBtn?.classList.add('active');
    }
  }

  open() {
    this.panel.hidden = false;
    this.syncTabs(true);
    this.$('chartMissing').hidden = this.charts.available;
    this.charts.init();
    if (!this.$('resultLabel').value && this.$('nameInput')) {
      this.$('resultLabel').value = this.$('nameInput').value;
    }
    this.refresh();
  }

  close() {
    this.panel.hidden = true;
    this.syncTabs(false);
  }

  saveRun() {
    const { engine, $ } = this;
    const message = $('saveRunMessage');
    if (engine.stats.evacuated === 0) {
      message.textContent = '⚠ Ejecuta la simulación antes de guardar una corrida.';
      return;
    }
    const label = $('resultLabel').value.trim() || `Corrida ${ComparisonStore.all().length + 1}`;
    const run = summarize(engine, label);
    try {
      ComparisonStore.add(run);
    } catch {
      message.textContent = 'No se pudo guardar (LocalStorage no disponible).';
      return;
    }
    message.textContent = run.complete
      ? `✔ Guardada: "${label}".`
      : `⚠ Guardada: "${label}" (evacuación incompleta).`;
    this.refresh();
  }

  runBenchmark() {
    const rows = benchmarkAlgorithms(this.engine);
    const body = this.$('benchBody');
    if (!rows.length) {
      body.innerHTML = '<tr><td colspan="5">Necesitas personas y al menos una salida en el plano.</td></tr>';
      return;
    }
    const fewest = Math.min(...rows.map(r => r.nodes));
    const fastest = Math.min(...rows.map(r => r.ms));

    body.innerHTML = rows.map(r => `
      <tr>
        <td><strong>${r.label}</strong></td>
        <td${r.nodes === fewest ? ' class="best"' : ''}>${r.nodes.toLocaleString('es-MX')}${r.nodes === fewest ? ' ★' : ''}</td>
        <td${r.ms === fastest ? ' class="best"' : ''}>${r.ms.toFixed(1)} ms</td>
        <td>${r.avgLength.toFixed(2)} m</td>
        <td>${r.found} / ${r.total}</td>
      </tr>
    `).join('');
  }

  renderTable(runs) {
    this.$('compareBody').innerHTML = runs.length
      ? runs.map((r, i) => `
        <tr>
          <td><strong>${escapeHtml(r.label)}</strong></td>
          <td><kbd>${escapeHtml(r.algorithm)}</kbd></td>
          <td>${r.k}</td>
          <td class="${r.complete ? 'best' : ''}">${r.time} s ${r.complete ? '✔' : '⚠ *'}</td>
          <td>${r.avgDist} m</td>
          <td>${r.replans} <small style="color:var(--muted)">(${r.replansBlocked}/${r.replansCongestion})</small></td>
          <td>${r.waits}</td>
          <td>${r.peakWaiting}</td>
          <td>${r.usage.map(u => `<kbd style="border-color:${u.active ? '#22c55e' : '#ef4444'};color:${u.active ? '#86efac' : '#fca5a5'}">S${u.id + 1}${u.active ? '' : '✗'}: ${u.n}</kbd>`).join(' ')}</td>
          <td><button class="danger" data-index="${i}" title="Quitar corrida">✕</button></td>
        </tr>
      `).join('')
      : '<tr><td colspan="10" style="text-align:center;color:var(--muted);padding:18px;">Aún no hay corridas guardadas. Ejecuta una simulación y pulsa "Guardar corrida".</td></tr>';
  }

  refresh() {
    const runs = ComparisonStore.all();
    this.renderTable(runs);
    this.charts.update(this.engine, runs);
  }

  update(now) {
    if (this.panel.hidden || now - this.lastRefresh < 500) return;
    this.lastRefresh = now;
    this.charts.update(this.engine, ComparisonStore.all());
  }
}
