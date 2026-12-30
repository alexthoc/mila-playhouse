// The closet panel: tabs for tops, pants, dresses and shoes, and a grid of big pictures to pick (no words).
// Only clothes she has: the ones that cost coins are sold in the mall's clothes shop and turn up here once bought.
import * as THREE from 'three';
import { burst } from '../../core/sparkles.js';
import { girl, hop } from '../../girl/girl.js';
import { ui, registerPanel } from '../../ui/panel.js';
import { OUTFITS } from '../catalog/clothes.js';
import { look, saveLook } from '../look.js';
import { applyOutfit, putOnTights } from '../clothes.js';
import { svgFor } from '../icons.js';
import { isLocked } from '../shop.js';

const TABS = [
  { key: 'shirts', label: 'Tops', icon: 'shirt' },
  { key: 'pants', label: 'Pants', icon: 'pants' },
  { key: 'dresses', label: 'Dresses', icon: 'dress' },
  { key: 'shoes', label: 'Shoes', icon: 'shoe' },
];
let activeTab = 'shirts';

function isSelected(tab, i) {
  if (tab === 'dresses') return look.dress === i;
  if (tab === 'shirts') return look.dress < 0 && look.shirt === i;
  if (tab === 'pants') return look.dress < 0 && look.pants === i;
  if (tab === 'tights') return look.tights === i;
  return look.shoes === i;
}
function renderTabs() {
  ui.tabs.innerHTML = '';
  TABS.forEach((t) => {
    const b = document.createElement('button');
    b.className = 'tab' + (t.key === activeTab ? ' active' : '');
    b.innerHTML = `<span class="tab-icon">${svgFor(t.icon, null)}</span><span>${t.label}</span>`;
    b.addEventListener('click', () => { activeTab = t.key; renderTabs(); renderItems(); });
    ui.tabs.appendChild(b);
  });
}
function renderItems() {
  ui.grid.innerHTML = '';
  addItems(activeTab, TABS.find((t) => t.key === activeTab).icon);
  if (activeTab === 'shoes') addItems('tights', 'tights'); // stockings go with the shoes
}
function addItems(tab, kind) {
  OUTFITS[tab].forEach((item, i) => {
    if (isLocked(tab, item)) return;
    const b = document.createElement('button');
    b.className = 'item' + (isSelected(tab, i) ? ' selected' : '');
    b.style.setProperty('--c', item.color);
    b.setAttribute('aria-label', item.name);
    b.innerHTML = `<div class="art">${svgFor(kind, item)}</div><div class="tick">✓</div>`;
    b.addEventListener('click', () => choose(tab, i));
    ui.grid.appendChild(b);
  });
}
export function choose(tab, i) {
  if (tab === 'dresses') look.dress = i;
  if (tab === 'shirts') { look.shirt = i; look.dress = -1; }
  if (tab === 'pants') { look.pants = i; look.dress = -1; }
  if (tab === 'shoes') look.shoes = i;
  if (tab === 'tights') { if (look.tights === i) look.tights = -1; else putOnTights(i); } // tap again to take them off
  applyOutfit();
  saveLook();
  renderItems();
  burst(girl.position.clone().add(new THREE.Vector3(0, 0.05, 0)), 16);
  hop();
}

registerPanel('closet', {
  title: 'My Closet',
  className: 'closet',
  onOpen() { activeTab = look.dress >= 0 ? 'dresses' : 'shirts'; },
  render() { renderTabs(); renderItems(); },
});
