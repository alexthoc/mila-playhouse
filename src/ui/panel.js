// The side panel (#wardrobe in index.html). It is shared: each feature registers its own panel "mode"
// with registerPanel(), and an object opens it by id. Panel modes never edit each other.
export const ui = {
  panel: document.getElementById('wardrobe'),
  tabs: document.getElementById('tabs'),
  grid: document.getElementById('items'),
  done: document.getElementById('done'),
  title: document.getElementById('panelTitle'),
};

const panels = {};
let current = null;

/**
 * id: unique name, e.g. 'closet'.
 * def.title: heading text. def.className: optional CSS class put on the panel while it shows.
 * def.render(): fills ui.tabs and ui.grid. def.onOpen(): optional, runs before render when it opens.
 */
export function registerPanel(id, def) {
  panels[id] = def;
}

/** Draw a panel's content (without opening it). */
export function renderPanel(id) {
  const def = panels[id];
  current = id;
  Object.entries(panels).forEach(([pid, p]) => { if (p.className) ui.panel.classList.toggle(p.className, pid === id); });
  ui.title.textContent = def.title;
  def.render();
}

export function openPanel(id) {
  const def = panels[id];
  if (def.onOpen) def.onOpen();
  renderPanel(id);
  ui.panel.classList.add('open');
}

export function closePanel() {
  ui.panel.classList.remove('open');
}

export const currentPanel = () => current;

let doneHandler = null;
/** What the "All done!" button does (set by core/stations.js). */
export function onDone(fn) { doneHandler = fn; }
ui.done.addEventListener('click', () => { if (doneHandler) doneHandler(); });
