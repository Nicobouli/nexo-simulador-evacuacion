const KEY = 'nexo:scenarios';

function readAll() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}

export const ScenarioStorage = {
  names() { return Object.keys(readAll()).sort(); },
  save(name, grid) {
    const all = readAll();
    all[name] = grid.toJSON();
    localStorage.setItem(KEY, JSON.stringify(all));
  },
  load(name, grid) {
    const data = readAll()[name];
    if (!data) return false;
    grid.loadJSON(data);
    return true;
  },
  remove(name) {
    const all = readAll();
    delete all[name];
    localStorage.setItem(KEY, JSON.stringify(all));
  }
};
