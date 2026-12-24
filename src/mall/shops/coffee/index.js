// The coffee shop: hot chocolate, a pink milkshake, a croissant and a cookie. She has it on the spot.
import * as THREE from 'three';
import { mat, mesh } from '../../../core/helpers.js';
import { game } from '../../../core/state.js';
import { closeStation } from '../../../core/stations.js';
import { enjoy } from '../../../objects/eating.js';
import { box, dot, line } from '../../paper.js';
import { shopPanel } from '../../shop.js';
import { likeMom } from '../../../family/dress-up.js';

const TREATS = [
  {
    id: 'cocoa', name: 'Hot chocolate', color: '#c98f5d', drink: true,
    svg: `<svg viewBox="0 0 100 100"><path d="M70 44 h8 a12 12 0 0 1 0 26 h-10" fill="none" stroke="#ff74a6" stroke-width="7"/><path d="M20 36 H74 L69 84 Q68 90 60 90 H34 Q26 90 25 84 Z" fill="#ff74a6"/>
      <ellipse cx="47" cy="36" rx="27" ry="9" fill="#7a4a30"/><circle cx="38" cy="33" r="8" fill="#fff"/><circle cx="52" cy="30" r="9" fill="#fff6ea"/><circle cx="60" cy="36" r="6" fill="#fff"/>
      <path d="M47 58 C47 52 38 51 38 57 C38 62 47 66 47 69 C47 66 56 62 56 57 C56 51 47 52 47 58Z" fill="#fff"/><path d="M36 20 q-5 -6 0 -12 M52 17 q-5 -6 0 -12" stroke="#d8c8e8" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'shake', name: 'Milkshake', color: '#ff9ec4', drink: true,
    svg: `<svg viewBox="0 0 100 100"><path d="M60 30 L70 4" stroke="#4fb8d8" stroke-width="6" stroke-linecap="round"/><path d="M28 36 H72 L65 88 Q64 92 58 92 H42 Q36 92 35 88 Z" fill="#ffb3d1"/><path d="M31 56 H69 L67 70 H33 Z" fill="#ff8fb8"/>
      <circle cx="38" cy="32" r="11" fill="#fff"/><circle cx="60" cy="32" r="11" fill="#fff"/><circle cx="49" cy="24" r="12" fill="#fff6fa"/><circle cx="48" cy="11" r="6" fill="#ff4d6d"/></svg>`,
  },
  {
    id: 'croissant', name: 'Croissant', color: '#ffc46b',
    svg: `<svg viewBox="0 0 100 100"><path d="M8 66 Q10 28 50 26 Q90 28 92 66 Q84 76 74 64 Q66 52 50 52 Q34 52 26 64 Q16 76 8 66Z" fill="#e8a24a"/><path d="M30 34 Q38 44 36 56 M50 27 V52 M70 34 Q62 44 64 56" stroke="#b9762a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M20 46 Q30 32 44 32" stroke="#ffd592" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'cookie', name: 'Cookie', color: '#d9a05b',
    svg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="52" r="38" fill="#c98a48"/><circle cx="50" cy="49" r="37" fill="#e3ad68"/><g fill="#6b4128"><circle cx="36" cy="38" r="6"/><circle cx="58" cy="30" r="5"/><circle cx="68" cy="50" r="6"/><circle cx="46" cy="56" r="5"/><circle cx="32" cy="64" r="5"/><circle cx="58" cy="70" r="6"/></g></svg>`,
  },
];

function model(id) {
  const g = new THREE.Group();
  const add = (geo, color, x = 0, y = 0, z = 0) => { const m = mesh(geo, color); m.position.set(x, y, z); g.add(m); return m; };
  if (id === 'cocoa') {
    add(new THREE.CylinderGeometry(0.055, 0.045, 0.1, 18), '#ff74a6');
    add(new THREE.CylinderGeometry(0.048, 0.048, 0.01, 18), '#7a4a30', 0, 0.048);
    [[-0.02, 0.01], [0.02, -0.01], [0, 0.025]].forEach(([x, z]) => add(new THREE.SphereGeometry(0.015, 8, 6), '#ffffff', x, 0.056, z));
    add(new THREE.TorusGeometry(0.028, 0.009, 6, 14), '#ff74a6', -0.06, 0, 0);
  } else if (id === 'shake') {
    add(new THREE.CylinderGeometry(0.05, 0.035, 0.14, 18), '#ffb3d1');
    add(new THREE.SphereGeometry(0.05, 14, 10), '#ffffff', 0, 0.075).scale.y = 0.7;
    add(new THREE.SphereGeometry(0.016, 8, 6), '#ff4d6d', 0, 0.115);
    add(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 6), '#4fb8d8', 0.025, 0.12).rotation.z = -0.25;
  } else if (id === 'croissant') {
    const m = mat('#e8a24a');
    [[-0.075, -0.02, 0.022], [-0.045, 0.005, 0.034], [0, 0.015, 0.042], [0.045, 0.005, 0.034], [0.075, -0.02, 0.022]].forEach(([x, y, r]) => add(new THREE.SphereGeometry(r, 12, 8), m, x, y));
  } else {
    add(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 20), '#e3ad68').rotation.x = Math.PI / 2;
    [[-0.03, 0.02], [0.02, 0.035], [0.035, -0.015], [-0.01, -0.035]].forEach(([x, y]) => add(new THREE.SphereGeometry(0.011, 8, 6), '#6b4128', x, y, 0.01));
  }
  return g;
}

let busy = false;
shopPanel('mall-coffee', {
  title: 'Sip sip!',
  items: () => TREATS,
  async onPick(t) {
    if (busy || game.state !== 'panel') return;
    busy = true;
    await enjoy(model(t.id), { drink: t.drink });
    busy = false;
    await closeStation();
  },
});

function cup(g, x, y, s = 1, color = '#ff74a6') {
  box(g, color, x - 17 * s, y - 24 * s, 34 * s, 24 * s, 7 * s);
  g.strokeStyle = color; g.lineWidth = 5 * s; g.beginPath(); g.arc(x + 19 * s, y - 13 * s, 7 * s, -1.4, 1.4); g.stroke();
}
function steam(g, x, y, s = 1) {
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 4 * s; g.lineCap = 'round';
  [-8, 6].forEach((d) => { g.beginPath(); g.moveTo(x + d * s, y); g.bezierCurveTo(x + (d - 9) * s, y - 9 * s, x + (d + 9) * s, y - 16 * s, x + d * s, y - 26 * s); g.stroke(); });
}

export default {
  id: 'coffee',
  awning: ['#a8643c', '#fff3dc'],
  sign(g) {
    g.scale(2.1, 2.1);
    cup(g, -3, 24, 1.35, '#a8643c'); steam(g, -2, -14, 0.9);
    line(g, '#a8643c', 5, -30, 31, 26, 31);
  },
  wall(g, w, h) {
    box(g, '#f7c99b', 0, 0, w, h);
    for (let x = 0; x < w; x += 46) box(g, '#fad5ae', x, 0, 23, h);
    box(g, '#a8643c', 0, h - 96, w, 96); box(g, '#8a4f2e', 0, h - 100, w, 8);
    for (let x = 14; x < w; x += 62) box(g, '#b8734a', x, h - 80, 48, 66, 8);
    // a round window onto the street side, with a cat asleep on the sill
    dot(g, '#8a4f2e', 72, 122, 53); dot(g, '#bfe9f2', 72, 122, 45); dot(g, '#ffffff', 56, 108, 16, 9); dot(g, '#ffffff', 72, 106, 13, 11);
    line(g, '#8a4f2e', 5, 72, 77, 72, 167); line(g, '#8a4f2e', 5, 27, 122, 117, 122);
    // shelves with cups, jars and a plant
    [104, 162].forEach((y, r) => {
      box(g, '#8a4f2e', 212, y, 222, 9, 4);
      for (let i = 0; i < 4; i++) cup(g, 238 + i * 40 + (r ? 34 : 0), y, 0.8, ['#ff74a6', '#4fb8d8', '#ffd23f', '#6cc49a'][(i + r) % 4]);
    });
    [[404, 104, '#7a4a30'], [232, 162, '#c98f5d']].forEach(([x, y, c]) => { box(g, '#ffffff', x - 13, y - 36, 26, 36, 6); box(g, c, x - 13, y - 25, 26, 25, 6); box(g, '#4a3f6b', x - 10, y - 42, 20, 8, 3); });
    // hanging lamps
    [170, 330].forEach((x) => { line(g, '#6b4128', 3, x, 0, x, 52); g.fillStyle = '#e0533d'; g.beginPath(); g.arc(x, 72, 24, Math.PI, 0); g.fill(); dot(g, '#fff3b8', x, 73, 11, 8); });
  },
  floor(g, w, h) {
    box(g, '#d99a66', 0, 0, w, h);
    for (let y = 0, r = 0; y < h; y += 31, r++) { line(g, '#c4834f', 2.5, 0, y, w, y); for (let x = (r % 2) * 60; x < w; x += 120) line(g, '#c4834f', 2.5, x, y, x, y + 31); }
  },
  build(shop) {
    shop.counter((g, w, h) => {
      const top = 66;
      // the coffee machine
      box(g, '#d8443c', 10, 8, 62, 58, 9); box(g, '#ffffff', 18, 16, 46, 13, 5); dot(g, '#ffd23f', 27, 22, 4); dot(g, '#6cc49a', 41, 22, 4); dot(g, '#4fb8d8', 55, 22, 4);
      box(g, '#7d1f1c', 20, 36, 42, 30, 4); box(g, '#c9ced6', 34, 34, 14, 9, 2); cup(g, 39, 65, 0.6, '#ffffff');
      // cakes under a glass bell
      g.fillStyle = 'rgba(200,238,250,.75)'; g.beginPath(); g.moveTo(150, top); g.lineTo(150, 44); g.arc(182, 44, 32, Math.PI, 0); g.lineTo(214, top); g.fill();
      dot(g, '#fff', 182, 10, 5); box(g, '#ffb3d1', 162, 40, 40, 24, 5); box(g, '#ffffff', 162, 34, 40, 11, 5); dot(g, '#ff4d6d', 182, 31, 5);
      box(g, '#8a4f2e', 0, top, w, 14, 6);
      box(g, '#c57c4c', 6, top + 12, w - 12, h - top - 12, 4);
      for (let x = 18; x < w - 40; x += 53) { box(g, '#d99467', x, top + 24, 42, h - top - 38, 8); }
      g.save(); g.translate(w / 2, top + 50); dot(g, '#fff3dc', 0, 0, 27); dot(g, '#7a4a30', 0, 0, 13, 18); line(g, '#fff3dc', 3, 3, -15, -4, 0, 3, 15); g.restore();
    }, 2.3, 1.62);
    shop.keeper(likeMom({ name: 'coffee', hair: '#96452a', style: 'bun', tie: '#4fae8b', dress: '#4fae8b', apron: '#fff3dc', eyes: '#5d9a5a' }));
    shop.station({
      panel: 'mall-coffee',
      bubble(g) { g.scale(2, 2); cup(g, -4, 24, 1.3); steam(g, -3, -13, 0.9); g.strokeStyle = '#e6a5c0'; steamLines(g); },
    });
  },
};
// the steam again, darker, so it shows on the white bubble
function steamLines(g) {
  g.lineWidth = 3.6;
  [-9, 5].forEach((d) => { g.beginPath(); g.moveTo(d - 1, -13); g.bezierCurveTo(d - 9, -20, d + 7, -26, d - 1, -35); g.stroke(); });
}
