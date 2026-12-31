// The ballet studio's furniture: the wall of mirrors with the barre, the piano, a picture of ballet shoes, a bench with bags.
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { mat, mesh, rbox, canvasTex, heartPath } from '../../core/helpers.js';
import { addObstacle } from '../../nav/nav.js';
import { ROOM } from './shell.js';

const gold = () => mat('#f2c14e', { metalness: 0.3, roughness: 0.4 });
// where the mirror looks out of the room (it has only two walls) it shows soft pink, not black
const MIRROR = { ...Reflector.ReflectorShader, fragmentShader: Reflector.ReflectorShader.fragmentShader.replace('blendOverlay( base.rgb, color )', 'mix( vec3( 0.9, 0.72, 0.8 ), blendOverlay( base.rgb, color ), base.a )') };
export const BARRE_X = -2.55, BARRE_Y = 0.74;

function mirrors(room) {
  const g = new THREE.Group(), W = 4.9, H = 2.05;
  // a real mirror: it draws the room once more, so its picture is small and only made every other frame
  const glass = new Reflector(new THREE.PlaneGeometry(W, H), { textureWidth: 1024, textureHeight: 700, color: 0xc4c4c8, clipBias: 0.002, multisample: 2, shader: MIRROR });
  const reflect = glass.onBeforeRender, hidden = [];
  let frame = 0;
  glass.onBeforeRender = function (...args) {
    if (frame++ % 2) return;
    const shown = hidden.filter((o) => o.visible);
    shown.forEach((o) => { o.visible = false; });
    reflect.apply(this, args);
    shown.forEach((o) => { o.visible = true; });
  };
  glass.position.z = 0.03;
  g.add(glass);
  [[W + 0.16, 0.09, 0, H / 2 + 0.04], [W + 0.16, 0.09, 0, -H / 2 - 0.04], [0.09, H + 0.16, -W / 2 - 0.04, 0], [0.09, H + 0.16, W / 2 + 0.04, 0]].forEach(([w, h, x, y]) => { const b = rbox(w, h, 0.09, 0.03, '#ffffff'); b.position.set(x, y, 0.045); g.add(b); });
  [-1, 1].forEach((s) => { const b = rbox(0.045, H, 0.04, 0.01, '#ffffff'); b.position.set(s * W / 6, 0, 0.045); g.add(b); });
  g.rotation.y = Math.PI / 2;
  g.position.set(-ROOM + 0.01, 1.4, 0);
  room.add(g);

  const rail = mesh(new THREE.CapsuleGeometry(0.032, 4.8, 6, 12), mat('#d79a5e', { roughness: 0.45 })); rail.rotation.x = Math.PI / 2; rail.position.set(BARRE_X, BARRE_Y, 0);
  room.add(rail);
  [-2.2, 0, 2.2].forEach((z) => {
    const post = mesh(new THREE.CylinderGeometry(0.022, 0.022, BARRE_Y, 12), gold()); post.position.set(BARRE_X, BARRE_Y / 2, z);
    const foot = mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.03, 20), gold()); foot.position.set(BARRE_X, 0.015, z);
    room.add(post, foot);
  });
  addObstacle([-3, BARRE_X + 0.1, -2.5, 2.5]);
  return { hidden };
}

function piano(room, x) {
  const p = new THREE.Group(), white = mat('#ffffff', { roughness: 0.35 });
  const add = (w, h, d, r, m, px, py, pz) => { const b = rbox(w, h, d, r, m); b.position.set(px, py, pz); p.add(b); return b; };
  add(1.3, 1.02, 0.34, 0.03, white, 0, 0.53, 0);
  add(1.38, 0.06, 0.42, 0.02, white, 0, 1.06, 0.01);
  add(1.3, 0.09, 0.32, 0.03, white, 0, 0.58, 0.28);
  [-1, 1].forEach((s) => { add(0.08, 0.56, 0.08, 0.02, white, s * 0.59, 0.28, 0.38); add(0.07, 0.16, 0.3, 0.02, white, s * 0.615, 0.68, 0.29); });
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.2), new THREE.MeshStandardMaterial({ roughness: 0.4, map: canvasTex([560, 96], (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 28; i++) { g.fillStyle = '#c9c4d0'; g.fillRect(i * 20, 0, 1.5, h); if (![2, 6].includes(i % 7)) { g.fillStyle = '#2d2733'; g.fillRect(i * 20 + 14, 0, 12, h * 0.6); } }
  }) }));
  keys.rotation.x = -Math.PI / 2; keys.position.set(0, 0.63, 0.315); p.add(keys);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.28), new THREE.MeshStandardMaterial({ map: canvasTex([220, 140], (g, w, h) => {
    g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b8a9c4'; g.lineWidth = 1.5;
    for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(12, 24 + r * 60 + i * 8); g.lineTo(w - 12, 24 + r * 60 + i * 8); g.stroke(); }
    g.fillStyle = '#7a5cc9'; for (let i = 0; i < 12; i++) { const nx = 26 + (i % 6) * 32, ny = 30 + Math.floor(i / 6) * 60 + ((i * 5) % 4) * 7; g.beginPath(); g.ellipse(nx, ny, 6, 4.5, -0.3, 0, 7); g.fill(); g.fillRect(nx + 4, ny - 22, 2, 22); }
    g.fillStyle = '#e9dff2'; g.fillRect(w / 2 - 1, 0, 2, h);
  }) }));
  sheet.position.set(0, 0.86, 0.2); sheet.rotation.x = -0.12; p.add(sheet);
  // flowers on top
  const vase = mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.15, 14), '#b48be8'); vase.position.set(0.42, 1.16, 0); p.add(vase);
  [['#ff74a6', 0, 0.13], ['#ffffff', -0.08, 0.09], ['#ffd23f', 0.08, 0.1], ['#ff9ec4', 0.02, 0.05]].forEach(([c, dx, dy], i) => { const f = mesh(new THREE.SphereGeometry(0.05, 12, 9), c); f.position.set(0.42 + dx, 1.24 + dy, (i % 2) * 0.05); p.add(f); });
  // stool
  const seat = mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.09, 24), '#ff8fbd'); seat.position.set(0, 0.44, 0.82);
  const leg = mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.4, 12), gold()); leg.position.set(0, 0.2, 0.82);
  const foot = mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.03, 20), gold()); foot.position.set(0, 0.015, 0.82);
  p.add(seat, leg, foot);
  p.position.set(x, 0, -2.74);
  room.add(p);
  addObstacle([x - 0.75, x + 0.75, -3, -1.7]);
}

function picture(room) { // ballet shoes in a gold frame
  const art = canvasTex([200, 240], (g, w, h) => {
    g.fillStyle = '#fff4f8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ff8fbd'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(74, 130); g.bezierCurveTo(60, 80, 120, 70, 100, 30); g.moveTo(126, 130); g.bezierCurveTo(140, 80, 80, 70, 100, 30); g.stroke();
    [[-1, 74], [1, 126]].forEach(([s, x]) => {
      g.fillStyle = '#ff8fbd'; g.beginPath(); g.ellipse(x, 165, 20, 46, s * -0.12, 0, 7); g.fill();
      g.fillStyle = '#ffd3e4'; g.beginPath(); g.ellipse(x, 148, 12, 24, s * -0.12, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(x - 5, 193, 5, 10, 0.3, 0, 7); g.fill();
    });
    g.fillStyle = '#ff5f98'; heartPath(g, 100, 18, 30);
  });
  const f = rbox(0.62, 0.74, 0.05, 0.02, gold()); f.position.set(1.18, 1.85, -ROOM + 0.02);
  const a = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.64), new THREE.MeshStandardMaterial({ map: art, roughness: 0.8 })); a.position.set(1.18, 1.85, -ROOM + 0.05);
  room.add(f, a);
}

function bench(room, x) { // dance bags waiting on a little bench
  const b = new THREE.Group(), seat = rbox(0.8, 0.09, 0.34, 0.04, '#ff9ec4'); seat.position.y = 0.36; b.add(seat);
  [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => { const l = rbox(0.05, 0.33, 0.05, 0.015, '#ffffff'); l.position.set(sx * 0.34, 0.17, sz * 0.12); b.add(l); }));
  [['#b48be8', -0.2], ['#8fd4f2', 0.2]].forEach(([c, dx]) => {
    const bag = rbox(0.28, 0.22, 0.18, 0.06, c); bag.position.set(dx, 0.52, 0); b.add(bag);
    const h = mesh(new THREE.TorusGeometry(0.075, 0.013, 8, 18, Math.PI), '#ffffff'); h.position.set(dx, 0.62, 0); b.add(h);
  });
  b.position.set(x, 0, -2.72); room.add(b);
  addObstacle([x - 0.42, x + 0.42, -3, -2.5]);
}

/** Returns the mirror: { hidden: things that don't show in it }. */
export function buildFurniture(room) {
  const mirror = mirrors(room);
  piano(room, -1.85);
  picture(room);
  bench(room, 0.95);
  return mirror;
}
