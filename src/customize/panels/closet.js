// The closet panel: tabs for tops, pants, dresses and shoes, and a grid of big pictures to pick (no words).
import * as THREE from 'three';
import { burst } from '../../core/sparkles.js';
import { girl, hop } from '../../girl/girl.js';
import { ui, registerPanel } from '../../ui/panel.js';
import { OUTFITS } from '../catalog/clothes.js';
import { look, saveLook } from '../look.js';
import { applyOutfit } from '../clothes.js';
import { svgFor } from '../icons.js';
import { shopButton, cancelAsking } from '../shop.js';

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
  return look.shoes === i;
}
function renderTabs() {
  ui.tabs.innerHTML = '';
  TABS.forEach((t) => {
    const b = document.createElement('button');
    b.className = 'tab' + (t.key === activeTab ? ' active' : '');
    b.innerHTML = `<span class="tab-icon">${svgFor(t.icon, null)}</span><span>${t.label}</span>`;
    b.addEventListener('click', () => { activeTab = t.key; cancelAsking(); renderTabs(); renderItems(); });
    ui.tabs.appendChild(b);
  });
}
function renderItems() {
  const kind = TABS.find((t) => t.key === activeTab).icon;
  ui.grid.innerHTML = '';
  OUTFITS[activeTab].forEach((item, i) => {
    const b = document.createElement('button');
    b.className = 'item' + (isSelected(activeTab, i) ? ' selected' : '');
    b.style.setProperty('--c', item.color);
    b.setAttribute('aria-label', item.name);
    b.innerHTML = `<div class="art">${svgFor(kind, item)}</div><div class="tick">✓</div>`;
    const tab = activeTab;
    shopButton(b, tab, item, () => choose(tab, i), renderItems);
    ui.grid.appendChild(b);
  });
}
export function choose(tab, i) {
  cancelAsking();
  if (tab === 'dresses') look.dress = i;
  if (tab === 'shirts') { look.shirt = i; look.dress = -1; }
  if (tab === 'pants') { look.pants = i; look.dress = -1; }
  if (tab === 'shoes') look.shoes = i;
  applyOutfit();
  saveLook();
  renderItems();
  burst(girl.position.clone().add(new THREE.Vector3(0, 0.05, 0)), 16);
  hop();
}

registerPanel('closet', {
  title: 'My Closet',
  className: 'closet',
  onOpen() { activeTab = look.dress >= 0 ? 'dresses' : 'shirts'; cancelAsking(); },
  render() { renderTabs(); renderItems(); },
});
