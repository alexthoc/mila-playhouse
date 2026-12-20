// The hair panel: colour swatches on top, hairstyles in the grid.
import * as THREE from 'three';
import { burst } from '../../core/sparkles.js';
import { girl, hop, twirl } from '../../girl/girl.js';
import { ui, registerPanel } from '../../ui/panel.js';
import { HAIR } from '../catalog/hair.js';
import { look, saveLook } from '../look.js';
import { applyHair } from '../hair.js';
import { hairSvg, ribbonSvg } from '../icons.js';
import { shopButton, cancelAsking } from '../shop.js';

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
  const ribbon = (HAIR.ribbons[look.ribbon] || HAIR.ribbons[0]).color;
  ui.grid.innerHTML = '';
  // ribbon colours: a row of bows above the hairstyles
  const row = document.createElement('div');
  row.className = 'ribbons';
  HAIR.ribbons.forEach((r, i) => {
    const b = document.createElement('button');
    b.className = 'swatch ribbon' + (look.ribbon === i ? ' active' : '');
    b.setAttribute('aria-label', r.name);
    b.innerHTML = ribbonSvg(r.color);
    b.addEventListener('click', () => chooseHair('ribbon', i));
    row.appendChild(b);
  });
  ui.grid.appendChild(row);
  HAIR.styles.forEach((st, i) => {
    const b = document.createElement('button');
    b.className = 'item' + (look.hair === i ? ' selected' : '');
    b.style.setProperty('--c', '#ffb3d1');
    b.innerHTML = `<div class="art">${hairSvg(st.id, col, ribbon)}</div><div class="name">${st.name}</div><div class="tick">✓</div>`;
    shopButton(b, 'hair', st, () => chooseHair('style', i), renderHair);
    ui.grid.appendChild(b);
  });
}
export function chooseHair(kind, i) {
  cancelAsking();
  if (kind === 'color') look.hairColor = i;
  else if (kind === 'ribbon') look.ribbon = i;
  else look.hair = i;
  applyHair();
  saveLook();
  renderHair();
  burst(girl.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 16);
  if (kind === 'style' && HAIR.styles[i].twirl) twirl(); else hop();
}

registerPanel('hair', {
  title: 'My Hair',
  className: 'hair',
  onOpen: cancelAsking,
  render: renderHair,
});
