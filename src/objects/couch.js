// The couch: tap it (or the TV) and she sits down and the TV comes on. She stays there,
// watching, until the next tap: then the TV goes off and she gets up.
import * as THREE from 'three';
import { mat, mesh, rbox, heartPath } from '../core/helpers.js';
import { burst } from '../core/sparkles.js';
import { onTick } from '../core/loop.js';
import { camera } from '../core/engine.js';
import { registerStation } from '../core/stations.js';
import { addObstacle } from '../nav/nav.js';
import { body, sitDown, standUp } from '../girl/girl.js';
import { makeBadge, makeGlow } from './props.js';
import { tv, setTV } from './tv.js';

// built facing +z (seat front at z = +CH_D / 2), turned into place by placeCouch
const couch = new THREE.Group();
const CH_L = 2.0, CH_D = 0.9, SEAT_Y = 0.46;
const fabric = new THREE.MeshStandardMaterial({ color: '#ff9ec4', roughness: 0.95 });
const fabricDark = mat('#ff86b6', { roughness: 0.95 });
const base = rbox(CH_L, 0.26, CH_D, 0.08, fabricDark); base.position.set(0, 0.2, 0);
const back = rbox(CH_L, 0.62, 0.26, 0.12, fabric); back.position.set(0, 0.6, -CH_D / 2 + 0.13);
const armL = rbox(0.24, 0.5, CH_D, 0.11, fabric); armL.position.set(-CH_L / 2 + 0.12, 0.42, 0);
const armR = armL.clone(); armR.position.x = CH_L / 2 - 0.12;
couch.add(base, back, armL, armR);
[-1, 1].forEach((s) => {
  const cushion = rbox(CH_L / 2 - 0.26, 0.14, CH_D - 0.3, 0.07, mat('#ffc2dc', { roughness: 0.95 }));
  cushion.position.set(s * (CH_L / 4 - 0.06), SEAT_Y - 0.07, 0.1);
  couch.add(cushion);
});
[[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => {
  const leg = mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.08, 10), '#c98f5d');
  leg.position.set(sx * (CH_L / 2 - 0.12), 0.04, sz * (CH_D / 2 - 0.1));
  couch.add(leg);
});
// throw pillows: a yellow one and a heart one
const pillowA = rbox(0.34, 0.32, 0.12, 0.06, '#ffd23f'); pillowA.position.set(-CH_L / 2 + 0.42, SEAT_Y + 0.17, -CH_D / 2 + 0.34); pillowA.rotation.set(-0.25, 0.2, 0.1);
const heartShape = new THREE.Shape();
heartShape.moveTo(0, -0.15);
heartShape.bezierCurveTo(-0.24, 0.01, -0.17, 0.19, 0, 0.09);
heartShape.bezierCurveTo(0.17, 0.19, 0.24, 0.01, 0, -0.15);
const pillowB = mesh(new THREE.ExtrudeGeometry(heartShape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 }), '#b48be8');
pillowB.position.set(CH_L / 2 - 0.42, SEAT_Y + 0.17, -CH_D / 2 + 0.3); pillowB.rotation.set(-0.25, -0.2, -0.1);
couch.add(pillowA, pillowB);

const badge = makeBadge((g) => {
  // a sofa
  g.fillStyle = '#ff9ec4';
  g.beginPath(); g.ellipse(0, -18, 62, 34, 0, Math.PI, 0); g.fill();
  g.fillRect(-62, -18, 124, 30);
  g.fillStyle = '#ff7ab0';
  g.beginPath(); g.arc(-62, 8, 20, 0, Math.PI * 2); g.arc(62, 8, 20, 0, Math.PI * 2); g.fill();
  g.fillRect(-82, 8, 40, 36); g.fillRect(42, 8, 40, 36);
  g.fillStyle = '#ffc2dc';
  g.fillRect(-44, 10, 88, 26);
  g.fillStyle = '#c98f5d'; g.fillRect(-76, 44, 10, 14); g.fillRect(66, 44, 10, 14);
  g.fillStyle = '#ffd23f'; heartPath(g, 0, -42, 30);
});

/** Put the couch in a room at (x, z), facing the way rotY turns it (0 = facing +z). */
export function placeCouch(parent, x, z, rotY) {
  couch.position.set(x, 0, z);
  couch.rotation.y = rotY;
  parent.add(couch);
  couch.updateMatrixWorld(true);
  const at = (lx, lz, y = 0) => couch.localToWorld(new THREE.Vector3(lx, y, lz));
  // footprint: a few boxes along its length so she can still walk close to a turned couch
  for (const lx of [-0.75, -0.25, 0.25, 0.75]) {
    const pts = [at(lx - 0.25, -CH_D / 2), at(lx + 0.25, -CH_D / 2), at(lx - 0.25, CH_D / 2 - 0.15), at(lx + 0.25, CH_D / 2 - 0.15)];
    addObstacle([Math.min(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.x)), Math.min(...pts.map((p) => p.z)), Math.max(...pts.map((p) => p.z))]);
  }
  const spot = at(0, CH_D / 2 + 0.55);
  const seat = at(0, 0.02, SEAT_Y);
  const glow = makeGlow(parent, spot.x, spot.z);
  const badgeY = 1.75;
  badge.position.copy(at(0, 0.1, badgeY));
  parent.add(badge);
  // camera while she watches: from the front of the room, far enough back to see her face and the TV
  const view = () => {
    const head = seat.clone().setY(1.25);
    const screenAt = tv.getWorldPosition(new THREE.Vector3());
    const target = head.clone().lerp(screenAt, 0.5).setY(1.15);
    const span = head.distanceTo(screenAt);
    const hTan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    const dist = Math.max(4.5, (span * 0.7) / hTan);
    return { target, pos: target.clone().addScaledVector(new THREE.Vector3(0.25, 0.45, 1).normalize(), dist) };
  };
  registerStation({
    id: 'couch',
    spot,
    face: rotY,
    stay: true,
    view,
    targets: [couch, tv],
    badge, glow, badgeY, phase: 0.6, pulseMat: fabric,
    async arrive() {
      await sitDown(seat);
      setTV(true);
      burst(tv.position.clone(), 26);
      watching = true;
    },
    async leave() {
      watching = false;
      setTV(false);
      await standUp(spot);
    },
  });
}

// while she watches she bounces happily now and then
let watching = false;
onTick((dt, elapsed) => {
  if (!watching) return;
  const k = (elapsed % 3.2) / 3.2;
  body.position.y = k < 0.25 ? Math.abs(Math.sin(k * 4 * Math.PI * 2)) * 0.035 : 0;
});
