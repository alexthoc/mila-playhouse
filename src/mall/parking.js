// The parking lot under the roof: the first place she gets to. The family's car waits here among the
// others. Tap it and it drives her home (the same ride as from school).
import * as THREE from 'three';
import { tween } from '../core/tween.js';
import { registerStation } from '../core/stations.js';
import { goToRoom } from '../core/rooms.js';
import { roomView } from '../core/engine.js';
import { girl, hop } from '../girl/girl.js';
import { makeBadge } from '../objects/props.js';
import { buildSUV, drive } from '../objects/car-trip.js';
import { heartPath } from '../core/helpers.js';
import { sfx, noise } from '../core/sound.js';
import { parentTo, parentStep, parentHide } from './parent.js';
import { paper, paperFloor, box, dot, line, poly } from './paper.js';
import { BACK, FRONT, LANE, LEFT, PARK_R, SHOP_H, CAR_X } from './layout.js';

function carDoor(ctx, out, t) {
  noise(ctx, out, t, { gain: 0.3, decay: 0.09, filter: { type: 'lowpass', freq: 420 } });
  noise(ctx, out, t, { gain: 0.1, decay: 0.03, filter: { type: 'bandpass', freq: 1800, q: 2 } });
}

// someone else's car, painted on the wall from the front
function otherCar(g, x, ground, color) {
  box(g, 'rgba(255,255,255,.9)', x + 34, ground - 128, 92, 44, 18); box(g, '#2f3a5c', x + 42, ground - 120, 76, 34, 12);
  box(g, '#25253a', x + 14, ground - 42, 30, 36, 8); box(g, '#25253a', x + 126, ground - 42, 30, 36, 8);
  box(g, color, x, ground - 88, 170, 56, 20);
  dot(g, '#fff6c9', x + 20, ground - 64, 11); dot(g, '#fff6c9', x + 150, ground - 64, 11); box(g, '#ffffff', x + 62, ground - 58, 46, 14, 4);
}

export function buildParking(mall) {
  const w = PARK_R - LEFT, mid = (PARK_R + LEFT) / 2;
  paper(mall, w, SHOP_H, mid, 0, BACK, (g, W, H) => {
    box(g, '#8fa0c9', 0, 0, W, H); box(g, '#7a8bb5', 0, H - 90, W, 90); box(g, '#ffd23f', 0, H - 98, W, 9);
    for (let x = 40; x < W; x += 250) box(g, '#fff6c9', x + 30, 20, 130, 13, 6);
    // the big P
    box(g, '#ffffff', 420, 62, 92, 92, 18); box(g, '#3f7fd6', 427, 69, 78, 78, 13);
    g.strokeStyle = '#ffffff'; g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(454, 132); g.lineTo(454, 85); g.lineTo(468, 85); g.arc(468, 98, 13, -Math.PI / 2, Math.PI / 2); g.lineTo(454, 111); g.stroke();
    // an arrow to the shops
    poly(g, '#ffffff', 566, 98, 640, 98, 640, 78, 684, 110, 640, 142, 640, 122, 566, 122);
    otherCar(g, 372, H, '#ff7a9a'); otherCar(g, 556, H, '#6fd6c0');
  }, { sharp: 200, solid: true });
  paperFloor(mall, w, FRONT - BACK, mid, 0.003, (FRONT + BACK) / 2, (g, W, H) => {
    box(g, '#67739a', 0, 0, W, H); box(g, '#7f8bb2', 0, 135, W, H - 135);
    [20, 352, 546, 734].forEach((x) => line(g, '#ffffff', 7, x, 0, x, 128));
    line(g, '#ffd23f', 6, 0, 135, W, 135);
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
  registerStation({
    id: 'mall-car',
    spot, face: Math.PI,
    targets: [car],
    badge, badgeY: 2.35, phase: 1.7,
    async arrive() {
      // in she gets
      const z = girl.position.z;
      hop();
      await tween(0.45, (k) => { girl.position.z = z - 0.75 * k; });
      girl.visible = false;
      sfx(carDoor);
      // then Mom or Dad, at the wheel
      await parentTo(CAR_X - 0.6);
      await parentStep(CAR_X - 0.6, -0.25, Math.PI, 0.45);
      parentHide();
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
