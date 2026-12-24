// The slide in the school playground, seen from the side: tap it and she climbs the ladder, sits down at the top,
// whooshes down with her arms in the air and hops off at the end.
import * as THREE from 'three';
import { mat, mesh, rbox, shade } from '../core/helpers.js';
import { tween, wait } from '../core/tween.js';
import { onTick } from '../core/loop.js';
import { burst } from '../core/sparkles.js';
import { registerStation } from '../core/stations.js';
import { sfx, tone, noise } from '../core/sound.js';
import { addFootprint } from '../nav/nav.js';
import { girl, arms, legs, turnTo, hop, sitDown, standUp, setFloor } from '../girl/girl.js';
import { makeBadge, floatSmiley, tapArea } from './props.js';
import { rideOn, rideOver } from './riding.js';

const TOP = 1.36;        // height of the platform
const RUNGS = 6;
const FOOT = { x: -1.72, y: 0 }, HEAD = { x: -1.3, y: TOP }; // the ladder
const WIDTH = 0.52;
const chute = new THREE.CatmullRomCurve3([[-0.72, TOP], [-0.45, TOP - 0.06], [0.1, 0.94], [0.7, 0.52], [1.2, 0.3], [1.72, 0.27]].map(([x, y]) => new THREE.Vector3(x, y, 0)));

/** A strip along the chute, from `low` to `high` above it, d deep. */
function strip(low, high, d, z, color) {
  const pts = chute.getSpacedPoints(28), shape = new THREE.Shape();
  pts.forEach((p, i) => (i ? shape.lineTo(p.x, p.y + high) : shape.moveTo(p.x, p.y + high)));
  pts.reverse().forEach((p) => shape.lineTo(p.x, p.y + low));
  const m = mesh(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }), mat(color, { roughness: 0.45 }));
  m.position.z = z - d / 2;
  return m;
}
function pole(x0, y0, x1, y1, z, r, color) {
  const m = mesh(new THREE.CylinderGeometry(r, r, Math.hypot(x1 - x0, y1 - y0), 10), color);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z);
  m.rotation.z = -Math.atan2(x1 - x0, y1 - y0);
  return m;
}
function buildSlide() {
  const slide = new THREE.Group(), side = WIDTH / 2;
  slide.add(strip(-0.05, 0, WIDTH, 0, '#ffd23f'), strip(-0.07, 0.12, 0.05, side, '#ff8fb8'), strip(-0.07, 0.12, 0.05, -side, '#ff8fb8'));
  const deck = rbox(0.66, 0.07, WIDTH + 0.08, 0.03, '#7a5cc9');
  deck.position.set(-1.01, TOP - 0.035, 0);
  slide.add(deck);
  [-side, side].forEach((z) => {
    slide.add(pole(FOOT.x, 0, HEAD.x, TOP, z, 0.03, '#7a5cc9'));
    slide.add(pole(-0.76, 0, -0.76, TOP, z, 0.035, '#7a5cc9'), pole(1.1, 0, 1.1, 0.3, z, 0.03, '#7a5cc9'));
    // the handrail beside the platform
    const rail = new THREE.CatmullRomCurve3([[-1.32, 0], [-1.3, 0.4], [-1.18, 0.55], [-0.88, 0.55], [-0.74, 0.38], [-0.7, 0.1]].map(([x, y]) => new THREE.Vector3(x, TOP + y, z)));
    slide.add(mesh(new THREE.TubeGeometry(rail, 24, 0.025, 8), '#4cc4b0'));
  });
  for (let i = 1; i < RUNGS; i++) {
    const rung = mesh(new THREE.CylinderGeometry(0.022, 0.022, WIDTH, 8), '#4cc4b0');
    rung.rotation.x = Math.PI / 2;
    rung.position.set(FOOT.x + (HEAD.x - FOOT.x) * i / RUNGS, TOP * i / RUNGS, 0);
    slide.add(rung);
  }
  return shade(slide);
}

const badge = makeBadge((g) => {
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = '#7a5cc9'; g.lineWidth = 8;
  g.beginPath(); g.moveTo(-58, 54); g.lineTo(-44, -42); g.moveTo(-32, 54); g.lineTo(-24, -42); g.stroke();
  g.lineWidth = 6; g.beginPath(); [-20, 4, 28].forEach((y) => { g.moveTo(-48, y); g.lineTo(-28, y); }); g.stroke();
  g.strokeStyle = '#ff8fb8'; g.lineWidth = 20; g.beginPath(); g.moveTo(-26, -40); g.bezierCurveTo(0, -36, 8, 44, 62, 46); g.stroke();
  g.strokeStyle = '#ffd23f'; g.lineWidth = 9; g.stroke();
});

// climbing: hands and feet go up in turns
let climb = null; // 0..1 up the ladder
let whee = 0;     // arms in the air
onTick(() => {
  if (climb !== null) {
    const step = Math.sin(climb * RUNGS * Math.PI);
    legs.forEach((l, i) => { l.pivot.rotation.x = -0.45 + (i ? step : -step) * 0.45; });
    arms.forEach((a, i) => {
      a.pivot.rotation.x = -1.4; // also tucks away a toy she carries
      a.reach.amount = 1;
      a.reach.at.set(a.side * 0.2, 0.86 + (i ? -step : step) * 0.1, 0.27);
    });
  }
  if (whee > 0) arms.forEach((a) => {
    a.pivot.rotation.x += (-2.5 - a.pivot.rotation.x) * whee;
    a.pivot.rotation.z += (-a.side * 0.35 - a.pivot.rotation.z) * whee;
  });
});

const tap = (ctx, out, t) => tone(ctx, out, t, { freq: 520, to: 380, type: 'triangle', gain: 0.12, decay: 0.08 });
function whoosh(ctx, out, t) {
  noise(ctx, out, t, { gain: 0.16, attack: 0.35, hold: 0.2, decay: 0.6, filter: { type: 'bandpass', freq: 500, q: 0.8 }, to: 1900 });
  tone(ctx, out, t, { freq: 620, to: 1250, gain: 0.07, attack: 0.1, hold: 0.45, decay: 0.4 });
}

let trips = 0;
/** Put the slide at (x, z): the ladder on the left, the end on the right. */
export function placeSlide(parent, x, z) {
  const slide = buildSlide();
  slide.position.set(x, 0, z);
  slide.add(tapArea(1.2, TOP + 0.6, 0.6, -1.15), tapArea(2.3, 1.1, 0.6, 0.6));
  parent.add(slide);
  addFootprint(slide.position, { x: [-1.8, 1.78], z: [-0.35, 0.3] });
  const badgeY = 2.75;
  badge.position.set(x - 0.1, badgeY, z);
  parent.add(badge);
  registerStation({
    id: 'slide',
    spot: new THREE.Vector3(x - 2.06, 0, z),
    face: Math.PI / 2,
    targets: [slide],
    badge, badgeY, phase: 0.6,
    async arrive() {
      // up the ladder. She stands a little left of the rung her feet are on
      const from = girl.position.clone();
      climb = 0;
      let rung = 0;
      await tween(1.9, (k) => {
        climb = k;
        girl.position.set(from.x + (x + HEAD.x - 0.16 - from.x) * k, TOP * k, z);
        const now = Math.floor(k * RUNGS);
        if (now > rung) { rung = now; sfx(tap); }
      }, (t) => t);
      climb = null;
      arms.forEach((a) => { a.reach.amount = 0; });
      setFloor(TOP);
      // to the middle of the platform, and down on the edge
      await tween(0.35, (k) => { girl.position.x = x + HEAD.x - 0.16 + 0.42 * k; });
      const top = chute.getPointAt(0.03);
      await sitDown(new THREE.Vector3(x + top.x, top.y, z), 0.5);
      await tween(0.3, (k) => { whee = k; });
      sfx(whoosh);
      const tipAt = (k) => { const t = chute.getTangentAt(k); return -Math.atan2(t.y, t.x); };
      const start = tipAt(0.03);
      await tween(1.25, (k) => {
        const u = 0.03 + k * 0.92, p = chute.getPointAt(u);
        rideOn(x + p.x, p.y, (tipAt(u) - start * (1 - Math.min(1, k * 8))) * 0.85);
        setFloor(p.y - 0.02); // her shadow slides along, and her legs stay stretched out
      }, (t) => (t < 0.75 ? t * t * 1.42 : 0.799 + (t - 0.75) * 0.804));
      setFloor(0);
      tween(0.25, (k) => { whee = 1 - k; });
      rideOver();
      await standUp(new THREE.Vector3(x + 2.05, 0, z));
      burst(girl.position.clone().setY(0.8), 26);
      trips++;
      floatSmiley();
      await hop();
      await turnTo(0, 0.3);
      await wait(0.1);
    },
  });
}

// hook for automated tests
window.__milasSlide = { get trips() { return trips; }, get climbing() { return climb !== null; } };
