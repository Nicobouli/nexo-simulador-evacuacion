import { Grid, CELL } from './simulator/grid.js';
import { Engine } from './simulator/engine.js';
import { Renderer } from './simulator/renderer.js';
import { History } from './simulator/history.js';
import { Toolbar } from './ui/toolbar.js';
import { Controls } from './ui/controls.js';
import { ScenarioStorage } from './ui/storage.js';
import { Help } from './ui/help.js';
import { ResultsPanel } from './ui/resultsPanel.js';

const $ = id => document.getElementById(id);
const grid = new Grid(40, 25);
const engine = new Engine(grid);
const renderer = new Renderer($('canvas'), grid, engine);
const controls = new Controls(engine, renderer);
new Help();
const results = new ResultsPanel(engine);

const viewSelect = $('viewSelect');
if (viewSelect) {
  viewSelect.value = 'iso';
  renderer.setMode('iso');
}

function updateCounters() {
  $('cWall').textContent = grid.count(CELL.WALL);
  $('cDoor').textContent = grid.count(CELL.DOOR);
  $('cExit').textContent = grid.count(CELL.EXIT);
  $('cObstacle').textContent = grid.count(CELL.OBSTACLE);
}

function refresh() {
  $('colsInput').value = grid.cols;
  $('rowsInput').value = grid.rows;
  engine.spawn();
  renderer.fit();
  updateCounters();
}

function updateHistoryButtons() {
  $('undoBtn').disabled = !history.canUndo;
  $('redoBtn').disabled = !history.canRedo;
}

const history = new History(grid, {
  onRestore: sizeChanged => {
    if (sizeChanged) refresh();
    else updateCounters();
  },
  onChange: updateHistoryButtons
});

function say(text) {
  if ($('message')) $('message').textContent = text;
}

function refreshSavedList() {
  $('savedSelect').innerHTML = ScenarioStorage.names().map(n => `<option>${n}</option>`).join('');
}

new Toolbar({
  canvas: $('canvas'),
  renderer,
  grid,
  history,
  buttonsContainer: $('tools'),
  hintElement: $('toolHint'),
  onChange: updateCounters
});

const canvasEl = $('canvas');
canvasEl.addEventListener('mousemove', e => {
  renderer.hoverCell = renderer.toCell(e);
});
canvasEl.addEventListener('mouseleave', () => {
  renderer.hoverCell = null;
});

const editToggle = $('editModeToggle');
if (editToggle) {
  editToggle.addEventListener('change', () => {
    canvasEl.style.pointerEvents = editToggle.checked ? 'auto' : 'none';
    $('tools').style.opacity = editToggle.checked ? '1' : '0.45';
    $('tools').style.pointerEvents = editToggle.checked ? 'auto' : 'none';
  });
}

$('undoBtn').addEventListener('click', () => history.undo());
$('redoBtn').addEventListener('click', () => history.redo());
window.addEventListener('keydown', e => {
  if (e.target.matches('input[type="text"], input[type="number"], textarea') || !(e.ctrlKey || e.metaKey)) return;
  const key = e.key.toLowerCase();
  if (key === 'z' && !e.shiftKey) {
    e.preventDefault();
    history.undo();
  } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
    e.preventDefault();
    history.redo();
  }
});

$('clearBtn').addEventListener('click', () => {
  history.begin();
  grid.clear();
  history.commit();
  refresh();
  say('Plano vaciado. Puedes deshacerlo con Ctrl+Z.');
});

$('resizeBtn').addEventListener('click', () => {
  const cols = Math.min(80, Math.max(10, Number($('colsInput').value) || 40));
  const rows = Math.min(50, Math.max(10, Number($('rowsInput').value) || 25));
  history.begin();
  grid.resize(cols, rows);
  history.commit();
  refresh();
});

$('saveBtn').addEventListener('click', () => {
  const name = $('nameInput').value.trim();
  if (!name) return say('Escribe un nombre para guardar el escenario.');
  try {
    ScenarioStorage.save(name, grid);
    say(`Guardado: "${name}".`);
    refreshSavedList();
  } catch {
    say('No se pudo guardar (LocalStorage no disponible).');
  }
});

$('loadBtn').addEventListener('click', () => {
  const name = $('savedSelect').value;
  if (!name) return say('Selecciona un escenario de la lista.');
  history.begin();
  if (ScenarioStorage.load(name, grid)) {
    history.commit();
    refresh();
    $('nameInput').value = name;
    say(`Cargado: "${name}".`);
  } else history.commit();
});

$('deleteBtn').addEventListener('click', () => {
  const name = $('savedSelect').value;
  if (!name) return say('Selecciona un escenario de la lista.');
  ScenarioStorage.remove(name);
  refreshSavedList();
  say(`Eliminado: "${name}".`);
});

let lastFrame = performance.now();
function frame(now) {
  const realDt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  engine.update(realDt);
  renderer.draw();
  controls.update(now);
  results.update(now);
  requestAnimationFrame(frame);
}

refreshSavedList();
refresh();
updateHistoryButtons();
requestAnimationFrame(frame);
