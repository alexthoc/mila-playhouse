// The toy shop: pick a teddy, a ball, a robot or a windmill and she plays with it right there.
// The Rumi Sword and the dolls Autumn and Melody (0 coins) she buys here once. From then on they are gone from the shop and wait
// in the toy box in her bedroom (objects/toy-box.js).
import * as THREE from 'three';
import { mat, mesh, rbox, starPath } from '../../../core/helpers.js';
import { tween, wait } from '../../../core/tween.js';
import { onTick } from '../../../core/loop.js';
import { burst } from '../../../core/sparkles.js';
import { game } from '../../../core/state.js';
import { closeStation } from '../../../core/stations.js';
import { girl, body, arms, hop } from '../../../girl/girl.js';
import { closePanel } from '../../../ui/panel.js';
import { floatSmiley } from '../../../objects/props.js';
import { frameHer } from '../../../objects/eating.js';
import { TOYS as TO_KEEP } from '../../../objects/carry.js';
import { isLocked } from '../../../customize/shop.js';
import { sfx, tone, noise } from '../../../core/sound.js';
import { box, dot, poly } from '../../paper.js';
import { shopPanel } from '../../shop.js';
import { likeDad } from '../../../family/dress-up.js';

// ---- sounds
const squeak = (ctx, out, t) => { tone(ctx, out, t, { freq: 700, to: 1250, gain: 0.12, decay: 0.12 }); tone(ctx, out, t + 0.16, { freq: 1100, to: 640, gain: 0.12, decay: 0.16 }); };
const boing = (ctx, out, t) => tone(ctx, out, t, { freq: 170, to: 460, type: 'triangle', gain: 0.2, decay: 0.28 });
const beeps = (ctx, out, t) => [660, 880, 740, 990].forEach((f, i) => tone(ctx, out, t + i * 0.12, { freq: f, type: 'square', gain: 0.05, decay: 0.08, filter: { type: 'lowpass', freq: 2200 } }));
const whirr = (ctx, out, t) => noise(ctx, out, t, { gain: 0.1, attack: 0.2, decay: 0.6, filter: { type: 'bandpass', freq: 500, q: 1 }, to: 1500 });

// play(toy, k): what it does in her hands, k goes 0..1 for each of the three rounds
const TOYS = [
  {
    id: 'teddy', name: 'Teddy', color: '#c98f5d', sound: squeak,
    play(toy, k) { toy.rotation.z = Math.sin(k * Math.PI * 2) * 0.3; body.rotation.z = Math.sin(k * Math.PI * 2) * 0.06; },
    svg: `<svg viewBox="0 0 100 100"><circle cx="28" cy="22" r="13" fill="#b9793f"/><circle cx="72" cy="22" r="13" fill="#b9793f"/><circle cx="28" cy="22" r="6" fill="#ffc9b0"/><circle cx="72" cy="22" r="6" fill="#ffc9b0"/><ellipse cx="50" cy="76" rx="27" ry="22" fill="#b9793f"/><ellipse cx="50" cy="78" rx="16" ry="15" fill="#e6b98a"/><circle cx="50" cy="38" r="27" fill="#c98a4e"/><ellipse cx="50" cy="47" rx="13" ry="10" fill="#f0cda3"/><circle cx="40" cy="34" r="4" fill="#3a2418"/><circle cx="60" cy="34" r="4" fill="#3a2418"/><ellipse cx="50" cy="42" rx="5" ry="3.5" fill="#3a2418"/><path d="M44 49 Q50 55 56 49" stroke="#3a2418" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M50 66 L36 59 V73 Z M50 66 L64 59 V73 Z" fill="#ff74a6"/></svg>`,
  },
  {
    id: 'ball', name: 'Ball', color: '#4fb8d8', sound: boing,
    play(toy, k) { toy.position.y = HOLD_Y + Math.sin(k * Math.PI) * 0.75; toy.rotation.x = k * Math.PI * 2; },
    svg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="#fff"/><path d="M50 50 L50 8 A42 42 0 0 1 86 29 Z" fill="#ff5a5f"/><path d="M50 50 L86 71 A42 42 0 0 1 50 92 Z" fill="#ffd23f"/><path d="M50 50 L14 71 A42 42 0 0 1 14 29 Z" fill="#4fb8d8"/><circle cx="50" cy="50" r="8" fill="#fff"/><circle cx="50" cy="50" r="42" fill="none" stroke="rgba(60,30,80,.15)" stroke-width="3"/><path d="M24 30 Q32 18 44 16" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".8"/></svg>`,
  },
  {
    id: 'robot', name: 'Robot', color: '#8fe0d6', sound: beeps,
    play(toy, k) { toy.rotation.y = Math.sin(k * Math.PI * 4) * 0.5; toy.position.y = HOLD_Y + Math.abs(Math.sin(k * Math.PI * 4)) * 0.05; },
    svg: `<svg viewBox="0 0 100 100"><path d="M50 16 V6" stroke="#4a3f6b" stroke-width="4"/><circle cx="50" cy="6" r="5" fill="#ff5a5f"/><rect x="24" y="16" width="52" height="34" rx="9" fill="#6cd0c4"/><rect x="31" y="23" width="38" height="20" rx="6" fill="#2f3a5c"/><circle cx="42" cy="33" r="5" fill="#ffe066"/><circle cx="58" cy="33" r="5" fill="#ffe066"/><rect x="28" y="53" width="44" height="30" rx="6" fill="#8fe0d6"/><circle cx="40" cy="68" r="5" fill="#ff74a6"/><circle cx="52" cy="68" r="5" fill="#ffd23f"/><rect x="60" y="61" width="7" height="14" rx="2" fill="#4fb8d8"/><rect x="13" y="55" width="12" height="24" rx="6" fill="#6cd0c4"/><rect x="75" y="55" width="12" height="24" rx="6" fill="#6cd0c4"/><rect x="33" y="84" width="13" height="11" rx="3" fill="#4a3f6b"/><rect x="54" y="84" width="13" height="11" rx="3" fill="#4a3f6b"/></svg>`,
  },
  {
    id: 'windmill', name: 'Windmill', color: '#c3a2ff', sound: whirr,
    play(toy, k) { toy.userData.spin.rotation.z = -k * Math.PI * 6; },
    svg: `<svg viewBox="0 0 100 100"><rect x="47" y="40" width="6" height="58" rx="3" fill="#a8643c"/><path d="M50 40 L50 6 Q74 10 50 40Z" fill="#ff74a6"/><path d="M50 40 L84 40 Q80 64 50 40Z" fill="#ffd23f"/><path d="M50 40 L50 74 Q26 70 50 40Z" fill="#4fb8d8"/><path d="M50 40 L16 40 Q20 16 50 40Z" fill="#9b7bff"/><circle cx="50" cy="40" r="6" fill="#fff"/></svg>`,
  },
  ...TO_KEEP,
];

const HOLD_Y = 0.68;
function model(id) {
  const g = new THREE.Group();
  const add = (geo, color, x = 0, y = 0, z = 0, to = g) => { const m = mesh(geo, color); m.position.set(x, y, z); to.add(m); return m; };
  if (id === 'teddy') {
    const fur = mat('#c98a4e'), dark = '#3a2418';
    add(new THREE.SphereGeometry(0.1, 16, 12), fur, 0, -0.05).scale.set(1, 1.1, 0.85);
    add(new THREE.SphereGeometry(0.06, 14, 10), '#e6b98a', 0, -0.05, 0.045);
    add(new THREE.SphereGeometry(0.09, 16, 12), fur, 0, 0.11);
    add(new THREE.SphereGeometry(0.038, 12, 8), '#f0cda3', 0, 0.09, 0.07);
    [-1, 1].forEach((s) => {
      add(new THREE.SphereGeometry(0.032, 10, 8), fur, s * 0.07, 0.18);
      add(new THREE.SphereGeometry(0.036, 10, 8), fur, s * 0.105, 0, 0.03);
      add(new THREE.SphereGeometry(0.042, 10, 8), fur, s * 0.065, -0.14, 0.05);
      add(new THREE.SphereGeometry(0.012, 8, 6), dark, s * 0.033, 0.13, 0.08);
      add(new THREE.ConeGeometry(0.025, 0.045, 8), '#ff74a6', s * 0.024, 0.025, 0.09).rotation.z = s * Math.PI / 2;
    });
    add(new THREE.SphereGeometry(0.012, 8, 6), dark, 0, 0.102, 0.108);
  } else if (id === 'ball') {
    ['#ff5a5f', '#ffffff', '#ffd23f', '#ffffff', '#4fb8d8', '#ffffff'].forEach((c, i) => add(new THREE.SphereGeometry(0.14, 8, 16, (i / 6) * Math.PI * 2, Math.PI / 3), c));
  } else if (id === 'robot') {
    const teal = mat('#6cd0c4'), light = mat('#8fe0d6');
    const part = (w, h, d, r, c, x, y, z = 0) => { const m = rbox(w, h, d, r, c); m.position.set(x, y, z); g.add(m); };
    part(0.17, 0.12, 0.13, 0.025, teal, 0, 0.12); part(0.13, 0.07, 0.02, 0.01, '#2f3a5c', 0, 0.12, 0.065);
    part(0.15, 0.14, 0.11, 0.02, light, 0, -0.02);
    [-1, 1].forEach((s) => { add(new THREE.SphereGeometry(0.016, 8, 6), '#ffe066', s * 0.03, 0.12, 0.078); part(0.035, 0.11, 0.05, 0.015, teal, s * 0.1, -0.02); part(0.05, 0.05, 0.08, 0.012, '#4a3f6b', s * 0.04, -0.115, 0.01); });
    add(new THREE.SphereGeometry(0.014, 8, 6), '#ff74a6', -0.03, 0, 0.058); add(new THREE.SphereGeometry(0.014, 8, 6), '#ffd23f', 0.03, 0, 0.058);
    add(new THREE.CylinderGeometry(0.005, 0.005, 0.06, 6), '#4a3f6b', 0, 0.2); add(new THREE.SphereGeometry(0.018, 10, 8), '#ff5a5f', 0, 0.235);
  } else {
    add(new THREE.CylinderGeometry(0.01, 0.01, 0.4, 8), '#a8643c', 0, 0.02, 0);
    const spin = new THREE.Group(); spin.position.set(0, 0.24, 0.03); g.add(spin); g.userData.spin = spin;
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, 0.16); s.quadraticCurveTo(0.12, 0.13, 0, 0);
    const geo = new THREE.ShapeGeometry(s);
    ['#ff74a6', '#ffd23f', '#4fb8d8', '#9b7bff'].forEach((c, i) => { const m = mesh(geo, mat(c, { side: THREE.DoubleSide })); m.rotation.z = -i * Math.PI / 2; spin.add(m); });
    add(new THREE.SphereGeometry(0.018, 10, 8), '#ffffff', 0, 0, 0.01, spin);
  }
  return g;
}

// both hands out in front, holding the toy (laid over the idle pose each frame)
let hold = 0;
onTick(() => {
  if (hold <= 0) return;
  arms.forEach((a) => {
    const r = a.pivot.rotation;
    r.x += (-1.25 - r.x) * hold;
    r.z += (-a.side * 0.32 - r.z) * hold;
  });
});

let playing = false;
async function playWith(t) {
  if (playing || game.state !== 'panel') return;
  playing = true;
  closePanel();
  frameHer();
  const toy = model(t.id);
  toy.position.set(0, HOLD_Y, 0.4);
  toy.scale.setScalar(0.01);
  body.add(toy);
  await tween(0.5, (k) => { hold = k; toy.scale.setScalar(0.01 + k * 0.99); });
  burst(girl.localToWorld(new THREE.Vector3(0, 0.6, 0.4)), 14);
  for (let i = 0; i < 3; i++) {
    sfx(t.sound);
    await tween(0.8, (k) => t.play(toy, k), (k) => k);
  }
  body.rotation.z = 0;
  hop();
  await floatSmiley();
  await wait(0.1);
  await tween(0.4, (k) => { hold = 1 - k; toy.scale.setScalar(Math.max(0.01, 1 - k)); });
  hold = 0;
  body.remove(toy);
  playing = false;
  await closeStation();
}
// just bought: she admires it in both hands, then it's off to the toy box at home
async function sendHome(t) {
  if (playing || game.state !== 'panel') return;
  playing = true;
  closePanel();
  frameHer();
  const toy = t.model();
  const { position, rotation } = t.hold?.show || { position: [-0.15, HOLD_Y, 0.4], rotation: [0, 0, -Math.PI / 2 + 0.35] };
  toy.position.set(...position);
  toy.rotation.set(...rotation);
  toy.scale.setScalar(0.01);
  body.add(toy);
  await tween(0.5, (k) => { hold = k; toy.scale.setScalar(0.01 + k * 0.99); });
  const at = girl.localToWorld(new THREE.Vector3(0, HOLD_Y, 0.4));
  burst(at, 20);
  hop();
  await floatSmiley();
  burst(at, 24);
  await tween(0.4, (k) => { hold = 1 - k; toy.scale.setScalar(Math.max(0.01, 1 - k)); });
  hold = 0;
  body.remove(toy);
  playing = false;
  await closeStation();
}
shopPanel('mall-toys', {
  title: 'Play time!',
  items: () => TOYS.filter((t) => t.price == null || isLocked(t.list, t)), // bought: it's at home now
  onPick: (t) => (t.price != null ? sendHome(t) : playWith(t)),
});

function bear(g, x, y, s, c = '#c98a4e') {
  g.save(); g.translate(x, y); g.scale(s, s);
  dot(g, c, -17, -66, 10); dot(g, c, 17, -66, 10); dot(g, c, 0, -20, 24, 22); dot(g, '#f0cda3', 0, -18, 13, 13); dot(g, c, 0, -52, 23, 21);
  dot(g, '#f0cda3', 0, -45, 11, 8); dot(g, '#3a2418', -8, -55, 3); dot(g, '#3a2418', 8, -55, 3); dot(g, '#3a2418', 0, -48, 4, 3);
  dot(g, c, -17, -5, 9, 7); dot(g, c, 17, -5, 9, 7);
  g.restore();
}
function beachBall(g, x, y, r) {
  dot(g, '#ffffff', x, y, r);
  ['#ff5a5f', '#ffd23f', '#4fb8d8'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, i * 2.094, i * 2.094 + 1.047); g.fill(); });
}

export default {
  id: 'toys',
  awning: ['#4fb8d8', '#ffe066'],
  sign(g) { bear(g, 0, 78, 2.05); },
  wall(g, w, h) {
    box(g, '#bfe6f7', 0, 0, w, h);
    g.fillStyle = '#d6f1fb';
    for (let i = 0; i < 22; i++) starPath(g, 24 + (i * 83) % w, 30 + (i * 57) % 200, 10);
    box(g, '#ffe066', 0, h - 60, w, 60); box(g, '#ffffff', 0, h - 66, w, 8);
    for (let x = 20; x < w; x += 62) dot(g, ['#ff74a6', '#4fb8d8', '#6cc49a', '#9b7bff'][(x / 62 | 0) % 4], x + 10, h - 30, 12);
    // shelves full of toys
    [[18, 112, 180], [18, 196, 180], [240, 116, 200]].forEach(([x, y, sw]) => box(g, '#ff8a5c', x, y, sw, 10, 5));
    bear(g, 50, 112, 0.7); bear(g, 100, 112, 0.55, '#e88fb0'); bear(g, 150, 112, 0.7, '#8c7aa6');
    beachBall(g, 48, 176, 20); beachBall(g, 172, 180, 16);
    // a rocket, blocks and a duck
    box(g, '#ffffff', 94, 140, 26, 48, 12); poly(g, '#ff5a5f', 94, 150, 107, 120, 120, 150); poly(g, '#ff5a5f', 84, 194, 95, 168, 95, 194); poly(g, '#ff5a5f', 130, 194, 119, 168, 119, 194); dot(g, '#4fb8d8', 107, 164, 7);
    [['#ff74a6', 250, 90], ['#ffd23f', 278, 90], ['#6cc49a', 264, 64]].forEach(([c, x, y]) => { box(g, c, x, y, 26, 26, 4); g.fillStyle = '#fff'; starPath(g, x + 13, y + 14, 8); });
    dot(g, '#ffd23f', 410, 98, 22, 17); dot(g, '#ffd23f', 422, 76, 13); poly(g, '#ff8a3c', 433, 72, 448, 77, 433, 82); dot(g, '#3a2418', 425, 73, 2.5);
  },
  floor(g, w, h) {
    // foam puzzle mats
    const c = ['#ffb3d1', '#ffe699', '#b5e8d5', '#cdbcf5'];
    for (let y = 0; y < 4; y++) for (let x = 0; x < w / 66; x++) { box(g, c[(x + y * 3) % 4], x * 66, y * 66, 66, 66); dot(g, c[(x + 1 + y * 3) % 4], x * 66 + 62, y * 66 + 33, 9); }
  },
  build(shop) {
    shop.counter((g, w, h) => {
      const top = 62;
      bear(g, 34, top, 0.72, '#e6b98a'); beachBall(g, 190, top - 20, 20);
      box(g, '#ff5a8f', 0, top, w, 14, 6); box(g, '#9b7bff', 6, top + 12, w - 12, h - top - 12, 4);
      const cols = ['#ff74a6', '#ffd23f', '#8fe0d6', '#ff8a5c'];
      for (let i = 0; i < 4; i++) { box(g, cols[i], 16 + i * 50, top + 26, 42, h - top - 42, 8); g.fillStyle = '#ffffff'; starPath(g, 37 + i * 50, top + 26 + (h - top - 42) / 2, 14); }
    }, 2.2, 1.58);
    shop.keeper(likeDad({ name: 'toys', hair: '#e8b04e', shirt: '#ffcf33', braces: '#d23a34', trousers: '#4f78d1', shoes: '#d23a34', eyes: '#4f8fd0' }));
    shop.station({ panel: 'mall-toys', bubble(g) { bear(g, 0, 70, 1.75); } });
  },
};
