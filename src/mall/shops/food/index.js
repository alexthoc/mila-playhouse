// The food shop: pizza, a burger, fries and an ice cream. She eats it on the spot.
// The nachos cost a coin: she buys them here once, and from then on they are in her fridge at home instead.
import * as THREE from 'three';
import { mesh } from '../../../core/helpers.js';
import { game } from '../../../core/state.js';
import { closeStation } from '../../../core/stations.js';
import { enjoy } from '../../../objects/eating.js';
import { NACHOS, nachosModel } from '../../../objects/nachos.js';
import { isLocked } from '../../../customize/shop.js';
import { box, dot, line, poly } from '../../paper.js';
import { shopPanel } from '../../shop.js';

const FOODS = [
  {
    id: 'pizza', name: 'Pizza', color: '#ffb347',
    svg: `<svg viewBox="0 0 100 100"><path d="M12 26 Q50 4 88 26 L52 94 Q50 97 48 94 Z" fill="#ffd23f"/><path d="M10 28 Q50 4 90 28 Q92 20 86 16 Q50 -4 14 16 Q8 20 10 28Z" fill="#d9903f"/><g fill="#e0533d"><circle cx="36" cy="36" r="8"/><circle cx="62" cy="34" r="8"/><circle cx="50" cy="60" r="8"/></g><g fill="#5fbf74"><circle cx="49" cy="42" r="3.5"/><circle cx="60" cy="50" r="3.5"/><circle cx="41" cy="52" r="3.5"/></g></svg>`,
  },
  {
    id: 'burger', name: 'Burger', color: '#e8a24a',
    svg: `<svg viewBox="0 0 100 100"><path d="M12 46 Q12 14 50 14 Q88 14 88 46 Z" fill="#e8a24a"/><g fill="#fff3dc"><ellipse cx="34" cy="28" rx="4" ry="2.5"/><ellipse cx="50" cy="22" rx="4" ry="2.5"/><ellipse cx="66" cy="29" rx="4" ry="2.5"/><ellipse cx="52" cy="34" rx="4" ry="2.5"/></g>
      <path d="M8 48 Q18 40 28 48 T48 48 T68 48 T92 48 V55 H8 Z" fill="#6ccf70"/><rect x="11" y="54" width="78" height="8" rx="4" fill="#ff5a4d"/><path d="M12 62 H88 L74 72 L62 63 Z" fill="#ffd23f"/><rect x="10" y="62" width="80" height="13" rx="6.5" fill="#7a4a30"/><path d="M12 76 H88 V80 Q88 90 78 90 H22 Q12 90 12 80 Z" fill="#e8a24a"/></svg>`,
  },
  {
    id: 'fries', name: 'Fries', color: '#ffd23f',
    svg: `<svg viewBox="0 0 100 100"><g fill="#ffd23f" stroke="#e8b020" stroke-width="1.5"><rect x="26" y="16" width="9" height="46" rx="2" transform="rotate(-9 30 40)"/><rect x="37" y="8" width="9" height="54" rx="2" transform="rotate(-3 41 35)"/><rect x="48" y="12" width="9" height="50" rx="2"/><rect x="58" y="6" width="9" height="56" rx="2" transform="rotate(5 62 34)"/><rect x="67" y="18" width="9" height="46" rx="2" transform="rotate(11 71 41)"/></g>
      <path d="M20 44 Q50 60 80 44 L72 92 H28 Z" fill="#ff5a5f"/><path d="M50 68 C50 62 41 61 41 67 C41 72 50 76 50 79 C50 76 59 72 59 67 C59 61 50 62 50 68Z" fill="#fff"/></svg>`,
  },
  {
    id: 'icecream', name: 'Ice cream', color: '#ff9ec4',
    svg: `<svg viewBox="0 0 100 100"><path d="M30 52 L50 97 L70 52 Z" fill="#e3ad68"/><path d="M36 64 L62 56 M42 78 L66 62 M58 78 L36 60" stroke="#c4834f" stroke-width="2.5"/><circle cx="36" cy="44" r="16" fill="#8fe0d6"/><circle cx="64" cy="44" r="16" fill="#fff0b8"/><circle cx="50" cy="26" r="18" fill="#ff9ec4"/><circle cx="50" cy="8" r="6" fill="#ff4d6d"/><path d="M42 18 l5 3 M56 22 l4 -4 M46 32 l4 3" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`,
  },
  NACHOS,
];

function model(id) {
  if (id === 'nachos') return nachosModel();
  const g = new THREE.Group();
  const add = (geo, color, x = 0, y = 0, z = 0) => { const m = mesh(geo, color); m.position.set(x, y, z); g.add(m); return m; };
  if (id === 'pizza') {
    const s = new THREE.Shape(); s.moveTo(0, -0.1); s.lineTo(0.065, 0.05); s.lineTo(-0.065, 0.05); s.closePath();
    add(new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: false }), '#ffd23f');
    const crust = add(new THREE.CapsuleGeometry(0.016, 0.12, 4, 8), '#d9903f', 0, 0.055, 0.007); crust.rotation.z = Math.PI / 2;
    [[-0.025, 0.02], [0.025, 0.015], [0, -0.03]].forEach(([x, y]) => { add(new THREE.CylinderGeometry(0.014, 0.014, 0.006, 12), '#e0533d', x, y, 0.016).rotation.x = Math.PI / 2; });
  } else if (id === 'burger') {
    add(new THREE.SphereGeometry(0.065, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#e8a24a', 0, 0.018).scale.y = 0.75;
    [['#6ccf70', 0.07, 0.014], ['#ff5a4d', 0.064, 0.004], ['#ffd23f', 0.068, -0.006], ['#7a4a30', 0.066, -0.02]].forEach(([c, r, y]) => add(new THREE.CylinderGeometry(r, r, c === '#7a4a30' ? 0.02 : 0.01, 18), c, 0, y));
    add(new THREE.CylinderGeometry(0.064, 0.055, 0.025, 18), '#e8a24a', 0, -0.042);
  } else if (id === 'fries') {
    add(new THREE.CylinderGeometry(0.05, 0.035, 0.09, 4), '#ff5a5f', 0, -0.03).rotation.y = Math.PI / 4;
    for (let i = 0; i < 7; i++) add(new THREE.BoxGeometry(0.012, 0.1, 0.012), '#ffd23f', -0.03 + i * 0.01, 0.035 + (i % 3) * 0.01, (i % 2 ? 1 : -1) * 0.012).rotation.z = (3 - i) * 0.07;
  } else {
    add(new THREE.ConeGeometry(0.04, 0.12, 14), '#e3ad68', 0, -0.05).rotation.x = Math.PI;
    [[-0.022, 0.025, '#8fe0d6'], [0.022, 0.025, '#fff0b8'], [0, 0.062, '#ff9ec4']].forEach(([x, y, c]) => add(new THREE.SphereGeometry(0.034, 14, 10), c, x, y));
    add(new THREE.SphereGeometry(0.012, 8, 6), '#ff4d6d', 0, 0.1);
  }
  return g;
}

let busy = false;
shopPanel('mall-food', {
  title: 'Yum yum!',
  items: () => FOODS.filter((f) => !f.price || isLocked(f.list, f)), // bought: it's at home now
  async onPick(f) {
    if (busy || game.state !== 'panel') return;
    busy = true;
    await enjoy(model(f.id));
    busy = false;
    await closeStation();
  },
});

function pizzaSlice(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  poly(g, '#ffd23f', -30, -26, 30, -26, 0, 38); box(g, '#d9903f', -36, -38, 72, 17, 8);
  dot(g, '#e0533d', -11, -10, 7); dot(g, '#e0533d', 12, -8, 7); dot(g, '#e0533d', 0, 12, 7);
  g.restore();
}

export default {
  id: 'food',
  awning: ['#e0533d', '#ffffff'],
  sign(g) { pizzaSlice(g, 0, 6, 1.75); },
  wall(g, w, h) {
    box(g, '#fff0c2', 0, 0, w, h);
    // checkerboard tiles along the bottom
    for (let r = 0; r < 4; r++) for (let x = 0; x < w / 24; x++) box(g, (x + r) % 2 ? '#e0533d' : '#ffffff', x * 24, h - 96 + r * 24, 24, 24);
    box(g, '#c23f2d', 0, h - 104, w, 9);
    // the pizza oven, with its fire
    box(g, '#c98f6b', 306, 0, 62, 120); g.fillStyle = '#d9a27a'; g.beginPath(); g.moveTo(246, h - 104); g.lineTo(246, 150); g.arc(337, 150, 91, Math.PI, 0); g.lineTo(428, h - 104); g.fill();
    for (let i = 0; i < 12; i++) box(g, '#c4865e', 262 + (i % 4) * 40 + (i > 3 && i < 8 ? 14 : 0), 86 + Math.floor(i / 4) * 34, 24, 12, 4);
    // the menu in pictures
    box(g, '#4a3f6b', 22, 62, 196, 112, 12); box(g, '#5d5185', 30, 70, 180, 96, 8);
    pizzaSlice(g, 66, 118, 0.85);
    box(g, '#e8a24a', 100, 96, 46, 18, 9); box(g, '#6ccf70', 97, 112, 52, 6, 3); box(g, '#7a4a30', 100, 117, 46, 9, 4); box(g, '#e8a24a', 100, 126, 46, 12, 5);
    poly(g, '#e3ad68', 166, 118, 194, 118, 180, 154); dot(g, '#ff9ec4', 180, 106, 16);
  },
  floor(g, w, h) {
    for (let y = 0; y < 5; y++) for (let x = 0; x < w / 50; x++) box(g, (x + y) % 2 ? '#ffd9a0' : '#fff6e2', x * 50, y * 50, 50, 50);
  },
  build(shop) {
    shop.counter((g, w, h) => {
      const top = 56;
      // a whole pizza on a stand, and ketchup and mustard
      box(g, '#c9ced6', 46, top - 12, 8, 12); dot(g, '#d9903f', 50, top - 15, 44, 9); dot(g, '#ffd23f', 50, top - 17, 38, 7); [28, 48, 70].forEach((x) => dot(g, '#e0533d', x, top - 17, 6, 3));
      [['#e0533d', 180], ['#ffd23f', 202]].forEach(([c, x]) => { box(g, c, x - 8, top - 34, 16, 34, 5); poly(g, c, x - 4, top - 34, x + 4, top - 34, x, top - 46); });
      box(g, '#c23f2d', 0, top, w, 14, 6); box(g, '#ffffff', 6, top + 12, w - 12, h - top - 12, 4);
      for (let x = 6; x < w - 12; x += 36) box(g, '#ffb59e', x, top + 14, 18, h - top - 14);
      dot(g, '#c23f2d', w / 2, top + 50, 31); dot(g, '#fff6e2', w / 2, top + 50, 26); pizzaSlice(g, w / 2, top + 51, 0.5);
      line(g, '#c23f2d', 5, 8, h - 4, w - 8, h - 4);
    }, 2.3, 1.52);
    const cook = shop.keeper({ skin: '#f6c9a6', hair: '#1d1a1c', hairStyle: 'short', top: '#ffffff', pants: '#e0533d', shoes: '#1c1b20', scale: 1.02 });
    // a cook's hat
    const hat = new THREE.Group();
    const band = mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.12, 20), '#ffffff'); band.position.y = 0.06;
    hat.add(band);
    [[-0.09, 0], [0.09, 0], [0, 0.07], [0, -0.07], [0, 0]].forEach(([x, z], i) => { const p = mesh(new THREE.SphereGeometry(0.12, 14, 10), '#ffffff'); p.position.set(x, i === 4 ? 0.2 : 0.16, z); hat.add(p); });
    hat.position.y = 1.76;
    cook.add(hat);
    shop.station({
      panel: 'mall-food', badgeY: 2.38,
      bubble(g) { pizzaSlice(g, 0, 4, 1.55); },
    });
  },
};
