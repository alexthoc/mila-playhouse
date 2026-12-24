// A door to another room. Tap it: she walks over, the door swings open, and the game fades into
// the other room, where she appears at that room's door back. Doors stand flat against a wall.
// A door she has never been through has a small bubble with a picture of the room it leads to
// (just to look at). Once she has gone through it (either way), it's just a door.
import * as THREE from 'three';
import { mesh, rbox, canvasTex, heartPath, starPath } from '../core/helpers.js';
import { tween, wait } from '../core/tween.js';
import { burst } from '../core/sparkles.js';
import { registerStation, stations } from '../core/stations.js';
import { load, save } from '../core/save.js';
import { goToRoom, arrivalFrom, currentRoom } from '../core/rooms.js';
import { addFootprint } from '../nav/nav.js';
import { girl, hop } from '../girl/girl.js';
import { makeBadge } from './props.js';
import { sfx, tone, noise } from '../core/sound.js';

const DOOR_W = 0.86, DOOR_H = 1.95;

// doors she has been through, saved: a door counts for both its sides ('bedroom|hall')
const SAVE_KEY = 'milas-room-doors-v1';
const used = load(SAVE_KEY, { used: [] });
const pairKey = (a, b) => [a, b].sort().join('|');
const isUsed = (a, b) => used.used.includes(pairKey(a, b));
// every door placed so far, so both sides lose their bubble together
const doors = [];
function markUsed(a, b) {
  const key = pairKey(a, b);
  if (used.used.includes(key)) return;
  used.used.push(key);
  save(SAVE_KEY, used);
  doors.filter((d) => d.key === key).forEach((d) => d.plain());
}

// rounded rectangle path (canvas roundRect isn't in older iPad Safari)
function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// bubble pictures: what's through the door
const ICONS = {
  bedroom(g) {
    // a little bed with a heart blanket
    g.fillStyle = '#c9b2ff';
    rr(g, -62, -44, 26, 92, 10); g.fill(); // headboard
    g.fillStyle = '#ffffff';
    rr(g, -40, -6, 104, 34, 10); g.fill(); // mattress
    g.fillStyle = '#fff'; g.strokeStyle = '#e6dcf5'; g.lineWidth = 4;
    rr(g, -38, -26, 34, 22, 9); g.fill(); g.stroke(); // pillow
    g.fillStyle = '#ff9fc6';
    rr(g, -6, -14, 72, 30, 10); g.fill(); // blanket
    g.fillStyle = '#ffd1e4'; heartPath(g, 30, -8, 18);
    g.fillStyle = '#e8c9a8';
    g.fillRect(-58, 28, 10, 22); g.fillRect(52, 28, 10, 22); // legs
  },
  living(g) {
    // a TV over a sofa
    g.fillStyle = '#6b5b95';
    rr(g, -46, -72, 92, 58, 10); g.fill();
    g.fillStyle = '#8fd3ff';
    rr(g, -38, -65, 76, 44, 6); g.fill();
    g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(18, -50, 9, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#7ccf70'; g.beginPath(); g.ellipse(-12, -22, 34, 12, 0, Math.PI, 0); g.fill();
    g.fillStyle = '#ff9ec4';
    rr(g, -62, 0, 124, 34, 14); g.fill(); // back
    g.fillStyle = '#ff7ab0';
    rr(g, -70, 14, 24, 40, 10); g.fill(); // arms
    rr(g, 46, 14, 24, 40, 10); g.fill();
    g.fillStyle = '#ffc2dc';
    rr(g, -48, 26, 96, 22, 8); g.fill(); // seat
    g.fillStyle = '#c98f5d'; g.fillRect(-60, 52, 8, 12); g.fillRect(52, 52, 8, 12);
  },
  bathroom(g) {
    // a bath full of bubbles with a rubber duck
    g.fillStyle = '#ffffff';
    [[-40, -10, 20], [-16, -22, 24], [12, -16, 20], [36, -6, 16], [-56, 6, 12]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); });
    g.strokeStyle = '#9fd8ff'; g.lineWidth = 4;
    [[52, -40, 9], [64, -62, 6], [-30, -56, 7]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); });
    g.fillStyle = '#ffd23f';
    g.beginPath(); g.ellipse(26, -26, 18, 12, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(38, -42, 10, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ff8c42'; g.beginPath(); g.moveTo(46, -44); g.lineTo(58, -40); g.lineTo(46, -37); g.fill();
    g.fillStyle = '#333'; g.beginPath(); g.arc(40, -45, 2.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#7cc4f2';
    g.beginPath(); g.moveTo(-72, 0); g.lineTo(72, 0); g.quadraticCurveTo(68, 46, 40, 46); g.lineTo(-40, 46); g.quadraticCurveTo(-68, 46, -72, 0); g.fill();
    g.fillStyle = '#ffd23f'; g.fillRect(-50, 44, 10, 14); g.fillRect(40, 44, 10, 14);
  },
  kitchen(g) {
    // a cupcake with a cherry on top
    g.fillStyle = '#9fd8ff';
    g.beginPath(); g.moveTo(-44, 0); g.lineTo(44, 0); g.lineTo(32, 62); g.lineTo(-32, 62); g.closePath(); g.fill();
    g.strokeStyle = '#d7efff'; g.lineWidth = 6;
    [-22, 0, 22].forEach((x) => { g.beginPath(); g.moveTo(x, 6); g.lineTo(x * 0.8, 56); g.stroke(); });
    g.fillStyle = '#ffb3d1';
    g.beginPath(); g.arc(-26, -4, 24, 0, Math.PI * 2); g.arc(26, -4, 24, 0, Math.PI * 2); g.arc(0, -22, 30, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffd23f'; g.fillRect(-20, -26, 8, 4); g.fillRect(10, -8, 8, 4); g.fillRect(-4, -40, 4, 8);
    g.fillStyle = '#ff4d6d'; g.beginPath(); g.arc(4, -56, 13, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#5fbf74'; g.lineWidth = 4; g.beginPath(); g.moveTo(6, -66); g.quadraticCurveTo(12, -80, 22, -82); g.stroke();
  },
  school(g) {
    // the blackboard with a sum and a star, and a desk
    g.fillStyle = '#c98f5d'; rr(g, -60, -68, 120, 78, 8); g.fill();
    g.fillStyle = '#3f8a6a'; g.fillRect(-52, -60, 104, 62);
    g.font = '900 34px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffffff'; g.fillText('1+2', -14, -28);
    g.fillStyle = '#ffd23f'; starPath(g, 35, -28, 13);
    g.fillStyle = '#e3b47c'; rr(g, -44, 26, 88, 12, 4); g.fill();
    g.fillStyle = '#8a9bb0'; g.fillRect(-38, 38, 7, 26); g.fillRect(31, 38, 7, 26);
  },
  playground(g) {
    // a slide on the grass in the sun
    g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(42, -48, 15, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#7ccf70'; g.fillRect(-70, 50, 140, 10);
    g.lineCap = 'round'; g.strokeStyle = '#7a5cc9'; g.lineWidth = 8;
    g.beginPath(); g.moveTo(-54, 48); g.lineTo(-42, -40); g.moveTo(-28, 48); g.lineTo(-22, -40); g.stroke();
    g.strokeStyle = '#ff74a6'; g.lineWidth = 15; g.beginPath(); g.moveTo(-26, -38); g.bezierCurveTo(0, -34, 8, 38, 58, 42); g.stroke();
  },
  home(g) {
    // a little house with a heart on the door
    g.fillStyle = '#ffe1c9'; g.fillRect(-48, -14, 96, 72);
    g.fillStyle = '#ff7a9a'; g.beginPath(); g.moveTo(-62, -10); g.lineTo(0, -66); g.lineTo(62, -10); g.closePath(); g.fill();
    g.fillStyle = '#bfe6ff'; rr(g, -38, 0, 24, 22, 4); g.fill(); rr(g, 14, 0, 24, 22, 4); g.fill();
    g.fillStyle = '#8a5a3b'; rr(g, -13, 22, 26, 36, 5); g.fill();
    g.fillStyle = '#ffd1e4'; heartPath(g, 0, 28, 14);
    g.fillStyle = '#7ccf70'; g.fillRect(-70, 56, 140, 8);
  },
  hall(g) {
    // the hall: a row of colourful doors on a runner rug
    [['#c9b2ff', -52], ['#a8e2c4', 0], ['#ffb3d1', 52]].forEach(([c, x]) => {
      g.fillStyle = '#ffffff'; rr(g, x - 23, -62, 46, 104, 6); g.fill(); // frame
      g.fillStyle = c; rr(g, x - 18, -56, 36, 98, 5); g.fill(); // door
      g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x + 10, -4, 4, 0, Math.PI * 2); g.fill(); // knob
    });
    g.fillStyle = '#9fd8ff'; rr(g, -70, 48, 140, 20, 8); g.fill(); // rug
    g.fillStyle = '#fff3c9'; starPath(g, 0, 58, 8);
  },
};

// soft warm light behind the door when it opens
const glimpseTex = canvasTex([64, 128], (g, w, h) => {
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, '#fff6d8'); grd.addColorStop(1, '#ffd9ec');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
});

// a word in chunky letters, each a different colour, on the door's top panel
const LETTER_COLS = ['#ff5f98', '#9b7bff', '#3fb6f0', '#ffb020', '#4cc47a'];
function nameSign(word) {
  const tex = canvasTex([256, 128], (g, w, h) => {
    g.font = `900 ${word.length > 4 ? 76 : 104}px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif`;
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    const widths = [...word].map((c) => g.measureText(c).width);
    const gap = 4;
    let x = (w - widths.reduce((a, b) => a + b + gap, -gap)) / 2;
    [...word].forEach((c, i) => {
      const y = h / 2 + (i % 2 ? 6 : -6); // a little bounce
      g.lineWidth = 12; g.strokeStyle = '#ffffff'; g.strokeText(c, x, y);
      g.fillStyle = LETTER_COLS[i % LETTER_COLS.length]; g.fillText(c, x, y);
      x += widths[i] + gap;
    });
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.38), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.8 }));
  sign.position.set(DOOR_W / 2, DOOR_H - 0.5, 0.068);
  return sign;
}

// opening a door: the latch clicks, a little creak, and a soft whoosh
function doorSound(ctx, out, t) {
  noise(ctx, out, t, { gain: 0.22, decay: 0.02, filter: { type: 'highpass', freq: 2500 } });
  tone(ctx, out, t + 0.04, { freq: 26, to: 48, type: 'sawtooth', gain: 0.1, attack: 0.06, hold: 0.22, decay: 0.15, filter: { type: 'bandpass', freq: 1100, q: 6 } });
  noise(ctx, out, t + 0.15, { gain: 0.05, attack: 0.15, decay: 0.3, filter: { type: 'bandpass', freq: 500, q: 0.7 }, to: 1500 });
}

/**
 * Put a door on a wall at (x, z). rotY is the way it faces into the room:
 * 0 = on the back wall facing +z, Math.PI / 2 = on the left wall facing +x.
 * to: the room it leads to. color: the door's colour.
 * name: optional word painted on the door in rainbow letters (e.g. 'MILA'), in place of the heart.
 * opts (optional): { icon: picture for its bubble (a key of ICONS) when it isn't the room it leads to,
 *   before: async function that plays after she steps through, before the fade,
 *   plain: true for just the colour, without the white panels and the heart }
 */
export function placeDoor(parent, x, z, rotY, to, color = '#9fd8ff', name = '', opts = {}) {
  const icon = opts.icon || to;
  const door = new THREE.Group();
  const frameCol = '#ffffff';
  const top = rbox(DOOR_W + 0.24, 0.14, 0.1, 0.04, frameCol); top.position.set(0, DOOR_H + 0.07, 0.05);
  const sideL = rbox(0.12, DOOR_H + 0.07, 0.1, 0.04, frameCol); sideL.position.set(-DOOR_W / 2 - 0.06, DOOR_H / 2, 0.05);
  const sideR = sideL.clone(); sideR.position.x = DOOR_W / 2 + 0.06;
  const glimpse = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_W, DOOR_H), new THREE.MeshBasicMaterial({ map: glimpseTex, toneMapped: false }));
  glimpse.position.set(0, DOOR_H / 2, 0.004);
  door.add(top, sideL, sideR, glimpse);
  // the door itself swings on a hinge on its left edge
  const hinge = new THREE.Group();
  hinge.position.set(-DOOR_W / 2, 0, 0.02);
  const doorMat = new THREE.MeshStandardMaterial({ color, roughness: 0.7 });
  const leaf = rbox(DOOR_W - 0.02, DOOR_H - 0.02, 0.05, 0.03, doorMat); leaf.position.set(DOOR_W / 2, DOOR_H / 2, 0.025);
  const panelTop = rbox(DOOR_W - 0.26, 0.62, 0.02, 0.04, '#ffffff'); panelTop.position.set(DOOR_W / 2, DOOR_H - 0.5, 0.055);
  const panelBot = rbox(DOOR_W - 0.26, 0.7, 0.02, 0.04, '#ffffff'); panelBot.position.set(DOOR_W / 2, 0.52, 0.055);
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, -0.07);
  heartShape.bezierCurveTo(-0.11, 0, -0.08, 0.08, 0, 0.04);
  heartShape.bezierCurveTo(0.08, 0.08, 0.11, 0, 0, -0.07);
  const heart = mesh(new THREE.ExtrudeGeometry(heartShape, { depth: 0.02, bevelEnabled: false }), '#ff74a6');
  heart.position.set(DOOR_W / 2, DOOR_H - 0.5, 0.06);
  const knob = mesh(new THREE.SphereGeometry(0.04, 14, 10), '#ffd23f'); knob.position.set(DOOR_W - 0.12, 0.98, 0.09);
  hinge.add(leaf, knob);
  if (!opts.plain) hinge.add(panelTop, panelBot, name ? nameSign(name) : heart);
  door.add(hinge);
  door.position.set(x, 0, z);
  door.rotation.y = rotY;
  parent.add(door);

  const fwd = new THREE.Vector3(Math.sin(rotY), 0, Math.cos(rotY));
  const spot = door.position.clone().addScaledVector(fwd, 0.62);
  // a thin footprint so nothing walks through the frame
  addFootprint(door.position, { x: [-Math.abs(fwd.z) * 0.55 - 0.02, Math.abs(fwd.z) * 0.55 + 0.02], z: [-Math.abs(fwd.x) * 0.55 - 0.02, Math.abs(fwd.x) * 0.55 + 0.02] });
  // when she comes back from `to`, she appears here facing into the room
  arrivalFrom(to, spot, rotY);

  const from = currentRoom();
  const id = `door-${from}-${to}`;
  // a new door gets a small bubble
  let badge = null;
  const badgeY = DOOR_H + 0.42;
  if (!isUsed(from, to)) {
    badge = makeBadge(ICONS[icon] || ICONS.bedroom);
    badge.scale.set(0.5, 0.5, 1);
    const bp = door.position.clone().addScaledVector(fwd, 0.25);
    badge.position.set(bp.x, badgeY, bp.z);
    parent.add(badge);
  }
  doors.push({
    key: pairKey(from, to),
    plain() {
      const st = stations[id];
      if (st && st.badge) { parent.remove(st.badge); st.badge = null; }
    },
  });

  registerStation({
    id,
    spot,
    face: rotY + Math.PI,
    targets: [door],
    badge, badgeY, phase: 2.1,
    async arrive() {
      markUsed(from, to);
      sfx(doorSound);
      await tween(0.5, (k) => { hinge.rotation.y = -1.35 * k; });
      burst(door.position.clone().addScaledVector(fwd, 0.3).setY(1.2), 24);
      const start = girl.position.clone();
      const into = door.position.clone().addScaledVector(fwd, 0.15);
      tween(0.45, (k) => { girl.position.lerpVectors(start, into, k); girl.position.y = 0; });
      await hop();
      if (opts.before) await opts.before();
      await goToRoom(to);
      hinge.rotation.y = 0;
      await wait(0.1);
    },
  });
}
