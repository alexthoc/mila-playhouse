// The bedroom curtains: tap them (or the window between them) and she walks to the window and pulls them
// shut. The room goes dim for night time, with the fairy lights still twinkling. Tap again (the sun
// bubble) and she opens them. They hang from the rod over the window on the back wall.
import * as THREE from 'three';
import { canvasTex, starPath } from '../core/helpers.js';
import { renderer } from '../core/engine.js';
import { tween, wait } from '../core/tween.js';
import { onTick } from '../core/loop.js';
import { burst } from '../core/sparkles.js';
import { registerStation } from '../core/stations.js';
import { currentRoom } from '../core/rooms.js';
import { arms } from '../girl/girl.js';
import { makeBadge, floatSmiley, tapArea } from './props.js';

const DAY = renderer.toneMappingExposure;
const NIGHT = DAY * 0.25; // how dark the room gets with the curtains shut

// pink fabric with little white stars and moons
const fabricTex = canvasTex([256, 256], (g, w, h) => {
  g.fillStyle = '#ff9ec4'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.85)';
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) starPath(g, x * 64 + (y % 2 ? 48 : 16), y * 64 + 20, 7);
  g.fillStyle = '#fff3b0';
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const cx = x * 64 + (y % 2 ? 16 : 48), cy = y * 64 + 52;
    g.beginPath(); g.arc(cx, cy, 8, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ff9ec4'; g.beginPath(); g.arc(cx + 4, cy - 3, 7, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff3b0';
  }
});
fabricTex.wrapS = fabricTex.wrapT = THREE.RepeatWrapping;
const fabricMat = new THREE.MeshStandardMaterial({ map: fabricTex, roughness: 0.95, side: THREE.DoubleSide });

const HALF = 1.05; // the rod's half-length: each curtain's outer edge hangs here
const OPEN_IN = 0.65; // where the inner edge sits when open (just over the window frame)
const DROP = 1.55; // curtain length
const SEGS = 28;

/** One curtain panel; side -1 = left, 1 = right. Its inner edge slides along the rod. */
function makePanel(side) {
  const geo = new THREE.PlaneGeometry(1, DROP, SEGS, 1);
  const m = new THREE.Mesh(geo, fabricMat);
  m.castShadow = false;
  m.receiveShadow = true;
  const base = [];
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) base.push(p.getX(i) + 0.5); // 0 at one edge .. 1 at the other
  function set(shut) {
    const inner = OPEN_IN * (1 - shut);
    const width = HALF - inner;
    const amp = 0.05 * (1 - shut) + 0.018; // gathered folds when open, flatter when drawn
    const uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const u = base[i]; // 0 = outer edge, 1 = inner edge
      const x = side * (HALF - u * width);
      p.setX(i, x);
      p.setZ(i, Math.sin(u * Math.PI * 2 * 5) * amp);
      uv.setX(i, (x + HALF) * 0.9);
    }
    p.needsUpdate = true; uv.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
  }
  return { m, set };
}

// bubble pictures: a moon over shut curtains (time for bed) and a sun over open ones (good morning)
function curtainIcon(g, shut) {
  g.scale(1.25, 1.25);
  g.fillStyle = '#c9b2ff'; g.fillRect(-58, -66, 116, 8); // rod
  g.fillStyle = shut ? '#3d3a7a' : '#9fdcff'; g.fillRect(-44, -54, 88, 96); // window
  if (shut) {
    g.fillStyle = '#ff9ec4';
    g.fillRect(-54, -58, 54, 108); g.fillRect(0, -58, 54, 108);
    g.strokeStyle = '#ff74a6'; g.lineWidth = 4;
    [-40, -24, -10, 14, 28, 42].forEach((x) => { g.beginPath(); g.moveTo(x, -56); g.lineTo(x, 48); g.stroke(); });
    // moon and star above
    g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(30, -40, 22, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ff9ec4'; g.beginPath(); g.arc(42, -50, 19, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; starPath(g, -26, -34, 11);
  } else {
    g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(0, -10, 22, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ffd23f'; g.lineWidth = 6; g.lineCap = 'round';
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      g.beginPath(); g.moveTo(Math.cos(a) * 30, -10 + Math.sin(a) * 30); g.lineTo(Math.cos(a) * 38, -10 + Math.sin(a) * 38); g.stroke();
    }
    g.fillStyle = '#ff9ec4';
    g.fillRect(-64, -58, 22, 108); g.fillRect(42, -58, 22, 108);
  }
}
const nightBadge = makeBadge((g) => curtainIcon(g, true));
const dayMat = makeBadge((g) => curtainIcon(g, false)).material;
const nightMat = nightBadge.material;

// both arms up while she pulls the curtains (laid over the idle pose each frame)
let reach = 0;
onTick(() => {
  if (reach <= 0) return;
  arms.forEach((a) => {
    const r = a.pivot.rotation;
    r.x += (-2.7 - r.x) * reach;
    r.z += (a.side * 0.35 - r.z) * reach;
  });
});

let shut = 0; // 0 open .. 1 drawn
let room = null;
// the room is dim while the curtains are shut and she's in it
onTick(() => {
  const e = currentRoom() === room ? DAY + (NIGHT - DAY) * shut : DAY;
  if (renderer.toneMappingExposure !== e) renderer.toneMappingExposure = e;
});

/** Hang the curtains over a window on the back wall, centred at (x, wallZ), rod at height y. */
export function placeCurtains(parent, x, wallZ, y = 2.57) {
  room = currentRoom();
  const group = new THREE.Group();
  const left = makePanel(-1), right = makePanel(1);
  left.set(0); right.set(0);
  left.m.position.y = right.m.position.y = -DROP / 2 + 0.02;
  // the window between the open curtains counts as the curtains too: they are thin to tap on their own
  group.add(left.m, right.m, tapArea(HALF * 2, DROP, 0.02, 0, 0.02 - DROP));
  group.position.set(x, y, wallZ + 0.17);
  parent.add(group);

  const spot = new THREE.Vector3(x, 0, wallZ + 0.95);
  const badgeY = 2.25;
  const badge = nightBadge;
  badge.position.set(x + 0.3, badgeY, wallZ + 0.45);
  parent.add(badge);

  registerStation({
    id: 'curtains',
    spot,
    face: Math.PI,
    targets: [group],
    badge, badgeY, phase: 0.9,
    async arrive() {
      const closing = shut < 0.5;
      await tween(0.3, (k) => { reach = k; });
      const from = shut, to = closing ? 1 : 0;
      await tween(1.1, (k) => {
        shut = from + (to - from) * k;
        left.set(shut); right.set(shut);
      });
      burst(group.position.clone().setY(1.5).setZ(wallZ + 0.4), 18);
      await tween(0.3, (k) => { reach = 1 - k; });
      reach = 0;
      badge.material = closing ? dayMat : nightMat;
      if (closing) await floatSmiley();
      else await wait(0.1);
    },
  });
}

// test hook: is it night in the bedroom?
window.__milasCurtains = { get shut() { return shut; } };
