// The street at the left end: sky, the town behind, the road with the family car parked on it.
// Tap the car and it drives her home (the same ride as from school).
import * as THREE from 'three';
import { tween } from '../core/tween.js';
import { registerStation } from '../core/stations.js';
import { goToRoom } from '../core/rooms.js';
import { roomView } from '../core/engine.js';
import { girl, hop } from '../girl/girl.js';
import { makeBadge, makeGlow } from '../objects/props.js';
import { buildSUV, drive } from '../objects/car-trip.js';
import { heartPath } from '../core/helpers.js';
import { sfx, noise } from '../core/sound.js';
import { paper, paperFloor, box, dot, line, poly } from './paper.js';
import { FRONT, LANE, LEFT, CAR_X } from './layout.js';

const START = -22; // the street goes on past the edge of the screen

function carDoor(ctx, out, t) {
  noise(ctx, out, t, { gain: 0.3, decay: 0.09, filter: { type: 'lowpass', freq: 420 } });
  noise(ctx, out, t, { gain: 0.1, decay: 0.03, filter: { type: 'bandpass', freq: 1800, q: 2 } });
}

function tree(g, x, y, s, color) {
  box(g, '#9a6a4a', x - 7 * s, y - 90 * s, 14 * s, 90 * s);
  dot(g, color, x, y - 120 * s, 48 * s, 56 * s);
  dot(g, 'rgba(255,255,255,.18)', x - 14 * s, y - 138 * s, 22 * s, 24 * s);
}

export function buildStreet(mall) {
  // a warm afternoon sky, a paper town and a hedge, each a bit further away
  paper(mall, 80, 34, 0, -10, -16, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#6fc7e8'); sky.addColorStop(0.6, '#c9eef2'); sky.addColorStop(1, '#ffe9cf');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) {
      const x = 300 + i * 670, y = 900 + ((i * 7) % 5) * 170;
      box(g, 'rgba(255,255,255,.9)', x, y, 340, 80, 40); box(g, 'rgba(255,255,255,.9)', x + 70, y - 60, 190, 110, 55);
    }
  }, { sharp: 24 });
  paper(mall, 56, 8, 0, -0.6, -9, (g, w, h) => {
    const cols = ['#a9d8dc', '#b7dfe0', '#9fcfd6', '#c3e4e2'];
    for (let x = 0, i = 0; x < w; i++) {
      const bw = 170 + ((i * 53) % 130), bh = 260 + ((i * 97) % 380);
      box(g, cols[i % 4], x, h - bh, bw, bh);
      for (let wy = h - bh + 34; wy < h - 60; wy += 62) for (let wx = x + 24; wx < x + bw - 30; wx += 46) box(g, 'rgba(255,255,255,.5)', wx, wy, 22, 32, 4);
      x += bw + 8;
    }
  }, { sharp: 40 });
  paper(mall, 44, 3.4, 0, -0.1, -3.2, (g, w, h) => {
    for (let x = 60, i = 0; x < w; x += 210, i++) tree(g, x, h - 40, 1.1 + (i % 3) * 0.25, ['#4fae8b', '#6cc49a', '#3f9c80'][i % 3]);
    for (let x = 0; x < w; x += 70) dot(g, '#58b58f', x, h - 6, 60, 52);
  }, { sharp: 80 });

  // the road, and the pavement she walks on
  const w = LEFT - START, mid = (LEFT + START) / 2;
  paperFloor(mall, w, 1.75, mid, 0, -0.875, (g, W, H) => {
    box(g, '#6a6480', 0, 0, W, H);
    for (let x = 20; x < W; x += 150) box(g, '#fff6df', x, 26, 80, 10, 5);
  });
  paperFloor(mall, w, FRONT, mid, 0.002, FRONT / 2, (g, W, H) => {
    box(g, '#f3dcc0', 0, 0, W, H); box(g, '#fff3e0', 0, 0, W, 14);
    for (let x = 0; x < W; x += 80) line(g, '#e2c5a3', 3, x, 14, x, H);
    line(g, '#e2c5a3', 3, 0, 72, W, 72);
  });

  // a street lamp and a flower pot by the mall's door
  paper(mall, 1.0, 3.0, -8.15, 0, -0.1, (g, W, H) => {
    box(g, '#4a3f6b', 45, 40, 10, H - 40, 5); box(g, '#4a3f6b', 32, H - 16, 36, 16, 6);
    dot(g, '#fff3b8', 50, 34, 30); dot(g, '#ffffff', 42, 26, 9); box(g, '#4a3f6b', 28, 0, 44, 10, 5);
  });

  // the family's car, parked
  const { car } = buildSUV();
  car.position.set(CAR_X, 0, -0.72);
  car.rotation.y = Math.PI; // pointing home
  mall.add(car);
  const spot = new THREE.Vector3(CAR_X + 0.1, 0, LANE);
  const badge = makeBadge((g) => {
    // the car with a little house over it: home
    box(g, '#9aa1a8', -64, 6, 128, 34, 12); poly(g, '#3c4a5c', -34, 8, -14, -20, 34, -20, 52, 8);
    dot(g, '#1b1c20', -36, 42, 16); dot(g, '#1b1c20', 36, 42, 16); dot(g, '#c9ced6', -36, 42, 8); dot(g, '#c9ced6', 36, 42, 8);
    box(g, '#ffe1c9', -20, -52, 40, 28); poly(g, '#ff7a9a', -28, -50, 0, -78, 28, -50);
    g.fillStyle = '#ff74a6'; heartPath(g, 0, -48, 18);
  });
  badge.position.set(CAR_X, 2.35, 0.3);
  mall.add(badge);
  const glow = makeGlow(mall, spot.x, spot.z);
  glow.raycast = () => {}; // the pavement is for walking
  registerStation({
    id: 'mall-car',
    spot, face: Math.PI,
    targets: [car],
    badge, badgeY: 2.35, phase: 1.7, glow,
    async arrive() {
      // in she gets
      const z = girl.position.z;
      hop();
      await tween(0.45, (k) => { girl.position.z = z - 0.75 * k; });
      girl.visible = false;
      sfx(carDoor);
      await tween(0.5, (k) => { car.position.y = Math.sin(k * Math.PI * 2) * 0.025; });
      const view = roomView();
      view.held = true; // the ride moves the camera
      await drive({ home: true });
      await goToRoom('hall');
      girl.visible = true;
    },
  });
}
