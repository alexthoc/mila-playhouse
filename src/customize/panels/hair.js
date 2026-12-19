// The hair panel: colour swatches on top, hairstyles in the grid.
import * as THREE from 'three';
import { burst } from '../../core/sparkles.js';
import { girl, hop } from '../../girl/girl.js';
import { ui, registerPanel } from '../../ui/panel.js';
import { HAIR } from '../catalog/hair.js';
import { look, saveLook } from '../look.js';
import { applyHair } from '../hair.js';
import { hairSvg } from '../icons.js';

function renderHair() {
  ui.tabs.innerHTML = '';
  HAIR.colors.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'swatch' + (look.hairColor === i ? ' active' : '');
    b.style.setProperty('--c', c.color);
    b.setAttribute('aria-label', c.name);
    b.innerHTML = '<span class="dot"></span>';
    b.addEventListener('click', () => chooseHair('color', i));
    ui.tabs.appendChild(b);
  });
  const col = HAIR.colors[look.hairColor].color;
  ui.grid.innerHTML = '';
  HAIR.styles.forEach((st, i) => {
    const b = document.createElement('button');
    b.className = 'item' + (look.hair === i ? ' selected' : '');
    b.style.setProperty('--c', '#ffb3d1');
    b.innerHTML = `<div class="art">${hairSvg(st.id, col)}</div><div class="name">${st.name}</div><div class="tick">✓</div>`;
    b.addEventListener('click', () => chooseHair('style', i));
    ui.grid.appendChild(b);
  });
}
export function chooseHair(kind, i) {
  if (kind === 'color') look.hairColor = i; else look.hair = i;
  applyHair();
  saveLook();
  renderHair();
  burst(girl.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 16);
  hop();
}

registerPanel('hair', {
  title: 'My Hair',
  className: 'hair',
  render: renderHair,
});
