// The toy box under the bedroom window. She walks over, the lid opens, and the panel shows the toys she bought at
// the mall: tap one to carry it in her right hand, or the empty hand to carry nothing. Stands with its back
// against a wall, facing +z.
import * as THREE from 'three';
import { mesh, rbox, starPath } from '../core/helpers.js';
import { tween } from '../core/tween.js';
import { burst } from '../core/sparkles.js';
import { registerStation } from '../core/stations.js';
import { addFootprint } from '../nav/nav.js';
import { hop } from '../girl/girl.js';
import { ui, registerPanel } from '../ui/panel.js';
import { makeBadge } from './props.js';
import { carry, carried, myToys } from './carry.js';
import { RUMI_SWORD, rumiSwordModel } from './rumi-sword.js';

const box = new THREE.Group();
const crate = rbox(0.75, 0.42, 0.5, 0.06, '#ffd23f'); crate.position.y = 0.21;
const inside = rbox(0.63, 0.02, 0.38, 0.01, '#a8741a'); inside.position.y = 0.415;
// the lid hangs on a hinge along the back edge
const lid = new THREE.Group();
lid.position.set(0, 0.43, -0.25);
const lidTop = rbox(0.8, 0.08, 0.55, 0.04, '#ffb800'); lidTop.position.set(0, 0.02, 0.25);
lid.add(lidTop);
const ball = mesh(new THREE.SphereGeometry(0.12, 20, 16), '#ff6b8b'); ball.position.set(0.55, 0.12, 0.2);
const block1 = rbox(0.16, 0.16, 0.16, 0.03, '#5ac8fa'); block1.position.set(-0.55, 0.08, 0.15); block1.rotation.y = 0.4;
const block2 = rbox(0.16, 0.16, 0.16, 0.03, '#9b7bff'); block2.position.set(-0.5, 0.24, 0.12); block2.rotation.y = -0.3;
box.add(crate, inside, lid, ball, block1, block2);
// her sword waits in the box, handle up, while she isn't carrying it
const sword = rumiSwordModel();
sword.position.set(0.1, 0.56, 0);
sword.rotation.z = Math.PI - 0.6;
sword.visible = false;
box.add(sword);

let open = 0;
function setLid(k) { open = k; lid.rotation.x = -1.6 * k; showSword(); }
function showSword() { sword.visible = open > 0.3 && carried() !== RUMI_SWORD.id && myToys().some((t) => t.id === RUMI_SWORD.id); }

// an open, empty hand with a red no-entry sign: carry nothing
const EMPTY_HAND = `<svg viewBox="0 0 100 100"><g fill="#f6c9a6" stroke="#dda27c" stroke-width="2.5" stroke-linejoin="round"><path d="M24 50 L10 36 Q5 30 10 26 Q15 22 20 27 L32 39 V16 Q32 9 38 9 Q44 9 44 16 V10 Q44 3 50 3 Q56 3 56 10 V16 Q56 10 62 10 Q68 10 68 17 V25 Q68 19 73.5 19 Q79 19 79 26 V56 Q79 86 52 86 Q36 86 30 68 Z"/><path d="M44 16 V38 M56 14 V38 M68 24 V40" fill="none" stroke-linecap="round"/></g>
  <circle cx="72" cy="72" r="26" fill="#fff"/><circle cx="72" cy="72" r="23" fill="#e8283c"/><rect x="57" y="67" width="30" height="10" rx="2.5" fill="#fff"/></svg>`;
const NOTHING = { id: null, name: 'Nothing', color: '#e9dcfb', svg: EMPTY_HAND };

function render() {
  ui.tabs.innerHTML = '';
  ui.grid.innerHTML = '';
  [NOTHING, ...myToys()].forEach((t) => {
    const b = document.createElement('button');
    b.className = 'item' + (carried() === t.id ? ' selected' : '');
    b.dataset.item = t.id || 'nothing';
    b.setAttribute('aria-label', t.name);
    b.style.setProperty('--c', t.color);
    b.innerHTML = `<div class="art">${t.svg}</div><div class="tick">✓</div>`;
    b.addEventListener('click', () => {
      if (carried() === t.id) return;
      carry(t.id);
      showSword();
      render();
      hop();
    });
    ui.grid.appendChild(b);
  });
}
registerPanel('toybox', { title: 'My Toys', className: 'toybox', render });

const badge = makeBadge((g) => {
  // a yellow toy box with a ball, a star and a block peeking out
  g.fillStyle = '#ff6b8b'; g.beginPath(); g.arc(-26, -14, 24, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#5ac8fa'; g.fillRect(18, -34, 34, 40);
  g.fillStyle = '#ff74a6'; starPath(g, 2, -40, 26);
  g.fillStyle = '#ffd23f'; g.fillRect(-54, 0, 108, 56);
  g.fillStyle = '#ffb800'; g.fillRect(-60, -6, 120, 16);
  g.fillStyle = '#ffffff'; starPath(g, 0, 33, 16);
});

// half-size floor footprint for walking around it (with the ball and blocks), relative to its position
const FOOTPRINT = { x: [-0.67, 0.67], z: [-0.25, 0.27] };

/** Put the toy box in a room with its back against the back wall at (x, z). */
export function placeToyBox(parent, x, z) {
  box.position.set(x, 0, z);
  parent.add(box);
  addFootprint(box.position, FOOTPRINT);
  const badgeY = 1.05;
  badge.position.set(x, badgeY, z + 0.1);
  parent.add(badge);
  // no floor glow of its own: the curtains' glow is on the same bit of floor, so it is shared
  registerStation({
    id: 'toybox',
    spot: new THREE.Vector3(x, 0, z + 0.7),
    face: Math.PI,
    panel: 'toybox',
    frameH: 1.9,
    targetY: 0.8,
    targets: [box],
    badge, badgeY, phase: 2.1,
    async arrive() {
      await tween(0.5, setLid);
      burst(new THREE.Vector3(x, 0.6, z), 24);
    },
    leave() { tween(0.5, (k) => setLid(1 - k)); },
  });
}
