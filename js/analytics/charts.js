const PALETTE = ['#22C55E', '#FACC15', '#A78BFA', '#F472B6', '#FB923C', '#2DD4BF'];
const BLUE = '#38BDF8';
const GREEN = '#22C55E';
const RED = '#EF4444';

export class Charts {
  constructor() {
    this.available = typeof Chart !== 'undefined';
    this.line = this.usage = this.compare = null;
  }

  init() {
    if (!this.available || this.line) return;

    Chart.defaults.color = '#8aa0b4';
    Chart.defaults.borderColor = 'rgba(56, 189, 248, 0.18)';
    Chart.defaults.font.family = '"JetBrains Mono", "Cascadia Mono", Consolas, monospace';

    const el = id => document.getElementById(id);
    const lineCanvas = el('chartLine');
    const lineCtx = lineCanvas.getContext('2d');

    this.lineGrad = lineCtx.createLinearGradient(0, 0, 0, 260);
    this.lineGrad.addColorStop(0, 'rgba(56, 189, 248, 0.38)');
    this.lineGrad.addColorStop(1, 'rgba(56, 189, 248, 0.02)');

    const tooltipPlugin = {
      backgroundColor: '#071420',
      titleColor: '#facc15',
      bodyColor: '#e6edf3',
      borderColor: '#38bdf8',
      borderWidth: 2,
      padding: 9,
      cornerRadius: 0,
      displayColors: true
    };

    const base = {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: {
          labels: { color: '#e6edf3', usePointStyle: true, pointStyle: 'rectRot', boxWidth: 9, padding: 14 }
        },
        tooltip: tooltipPlugin
      }
    };

    this.line = new Chart(lineCanvas, {
      type: 'line',
      data: { datasets: [] },
      options: {
        ...base,
        parsing: false,
        interaction: { mode: 'nearest', axis: 'x', intersect: false },
        elements: {
          point: { radius: 0, hoverRadius: 5, pointStyle: 'rectRot' },
          line: { tension: 0 }
        },
        scales: {
          x: {
            type: 'linear',
            min: 0,
            title: { display: true, text: 'TIEMPO SIMULADO (S)', color: '#8aa0b4' },
            grid: { color: 'rgba(56, 189, 248, 0.14)' }
          },
          y: {
            min: 0,
            max: 100,
            title: { display: true, text: 'EVACUADAS (%)', color: '#8aa0b4' },
            grid: { color: 'rgba(56, 189, 248, 0.14)' }
          }
        }
      }
    });

    this.usage = new Chart(el('chartUsage'), {
      type: 'bar',
      data: {
        labels: [],
        datasets: [
          {
            label: 'Personas evacuadas',
            data: [],
            backgroundColor: [],
            borderColor: [],
            borderWidth: 2,
            borderRadius: 0,
            maxBarThickness: 50
          }
        ]
      },
      options: {
        ...base,
        plugins: { ...base.plugins, legend: { display: false } },
        scales: {
          x: { grid: { display: false } },
          y: {
            beginAtZero: true,
            ticks: { precision: 0 },
            title: { display: true, text: 'PERSONAS', color: '#8aa0b4' },
            grid: { color: 'rgba(56, 189, 248, 0.14)' }
          }
        }
      }
    });

    this.compare = new Chart(el('chartCompare'), {
      type: 'bar',
      data: { labels: [], datasets: [] },
      options: {
        ...base,
        scales: {
          x: { grid: { display: false } },
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(56, 189, 248, 0.14)' }
          }
        }
      }
    });
  }

  update(engine, saved) {
    if (!this.line) return;
    const total = engine.stats.total || 1;

    const datasets = [
      {
        label: 'Corrida actual',
        borderColor: BLUE,
        backgroundColor: this.lineGrad,
        borderWidth: 2.5,
        fill: true,
        data: engine.stats.timeline.map(([t, e]) => ({ x: t, y: (e / total) * 100 }))
      }
    ];

    saved.forEach((run, i) =>
      datasets.push({
        label: run.label,
        borderColor: PALETTE[i % PALETTE.length],
        backgroundColor: 'transparent',
        borderWidth: 2,
        borderDash: [5, 3],
        fill: false,
        data: run.timeline.map(([t, pct]) => ({ x: t, y: pct }))
      })
    );
    this.line.data.datasets = datasets;
    this.line.update('none');

    const active = new Set(engine.exits.map(e => e.id));
    const ids = engine.allExitIds();
    this.usage.data.labels = ids.map(
      id => `Salida S${id + 1}${active.has(id) ? '' : ' (bloq.)'}`
    );
    this.usage.data.datasets[0].data = ids.map(id => engine.stats.usage[id] || 0);
    this.usage.data.datasets[0].backgroundColor = ids.map(id =>
      active.has(id) ? 'rgba(34, 197, 94, 0.45)' : 'rgba(239, 68, 68, 0.45)'
    );
    this.usage.data.datasets[0].borderColor = ids.map(id =>
      active.has(id) ? GREEN : RED
    );
    this.usage.update('none');

    this.compare.data.labels = saved.map(r => r.label);
    this.compare.data.datasets = [
      {
        label: 'Tiempo (s)',
        data: saved.map(r => r.time),
        backgroundColor: 'rgba(56, 189, 248, 0.5)',
        borderColor: '#38BDF8',
        borderWidth: 1.5,
        borderRadius: 0
      },
      {
        label: 'Dist. prom. (m)',
        data: saved.map(r => r.avgDist),
        backgroundColor: 'rgba(250, 204, 21, 0.5)',
        borderColor: '#FACC15',
        borderWidth: 1.5,
        borderRadius: 0
      },
      {
        label: 'Replanificaciones',
        data: saved.map(r => r.replans),
        backgroundColor: 'rgba(167, 139, 250, 0.5)',
        borderColor: '#A78BFA',
        borderWidth: 1.5,
        borderRadius: 0
      }
    ];
    this.compare.update('none');
  }
}
