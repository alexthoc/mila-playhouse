// The bed: tap it and she climbs in, lies down under the blanket and sleeps (Zzz) until the next tap.
// Head against the back wall, foot facing +z. She gets in from the left side (-x).
import * as THREE from 'three';
import { mat, mesh, rbox, canvasTex, heartPath } from '../core/helpers.js';
import { tween, wait } from '../core/tween.js';
import { onTick } from '../core/loop.js';
import { burst } from '../core/sparkles.js';
import { registerStation, leaveStay } from '../core/stations.js';
import { addFootprint } from '../nav/nav.js';
import { girl, setEyesClosed } from '../girl/girl.js';
import { makeBadge, makeGlow } from './props.js';
import { loopSound, tone, noise } from '../core/sound.js';

const bed = new THREE.Group();
const frameCol = '#ffffff';
const bedBase = rbox(1.45, 0.32, 2.25, 0.08, frameCol); bedBase.position.set(0, 0.26, 0);
const legs = [[-0.62, -1.02], [0.62, -1.02], [-0.62, 1.02], [0.62, 1.02]].map(([x, z]) => {
  const l = rbox(0.12, 0.14, 0.12, 0.03, '#f1d7b8'); l.position.set(x, 0.07, z); return l;
});
const mattress = rbox(1.36, 0.2, 2.14, 0.08, '#fdfbff'); mattress.position.set(0, 0.5, 0.02);
const duvetTex = canvasTex([256, 256], (g, w, h) => {
  g.fillStyle = '#ff9fc6'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffd1e4';
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) heartPath(g, x * 64 + 32 + (y % 2 ? 16 : -16), y * 64 + 18, 26);
}, [2, 2]);
const duvetMat = new THREE.MeshStandardMaterial({ map: duvetTex, roughness: 0.9 });
const duvet = rbox(1.48, 0.14, 1.5, 0.07, duvetMat);
duvet.position.set(0, 0.6, 0.38);
const fold = rbox(1.5, 0.12, 0.26, 0.06, '#fff0f6'); fold.position.set(0, 0.64, -0.3);
const pillow = rbox(0.95, 0.16, 0.42, 0.08, '#ffffff'); pillow.position.set(0, 0.67, -0.75); pillow.rotation.x = -0.15;
const headboard = new THREE.Group();
const hbShape = new THREE.Shape();
hbShape.moveTo(-0.74, 0);
hbShape.lineTo(-0.74, 0.8);
hbShape.quadraticCurveTo(-0.74, 1.2, -0.35, 1.2);
hbShape.quadraticCurveTo(0, 1.45, 0.35, 1.2);
hbShape.quadraticCurveTo(0.74, 1.2, 0.74, 0.8);
hbShape.lineTo(0.74, 0);
const hbMat = mat('#d9c2ff');
const hb = mesh(new THREE.ExtrudeGeometry(hbShape, { depth: 0.1, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 4 }), hbMat);
hb.position.set(0, 0.1, -1.16);
headboard.add(hb);
// a little Christmas elf in red sitting on the pillow: pointy hat with a pompom, white fluffy trim, pointy ears and shoes
const elf = new THREE.Group();
const elfRed = mat('#e0312f');
const elfWhite = mat('#ffffff');
const elfSkin = mat('#ffd9bf');
const eBody = mesh(new THREE.SphereGeometry(0.12, 18, 14), elfRed); eBody.scale.set(1, 1.15, 0.9); eBody.position.y = 0.13;
const eBelt = mesh(new THREE.TorusGeometry(0.105, 0.022, 8, 20), '#2f2f3a'); eBelt.rotation.x = Math.PI / 2; eBelt.position.y = 0.12;
const eBuckle = rbox(0.045, 0.04, 0.02, 0.008, '#ffd23f'); eBuckle.position.set(0, 0.12, 0.115);
const eCollar = mesh(new THREE.TorusGeometry(0.06, 0.025, 8, 18), elfWhite); eCollar.rotation.x = Math.PI / 2; eCollar.position.y = 0.245;
const eHead = mesh(new THREE.SphereGeometry(0.095, 20, 16), elfSkin); eHead.position.y = 0.33;
const eEarL = mesh(new THREE.ConeGeometry(0.028, 0.09, 8), elfSkin); eEarL.position.set(-0.1, 0.34, 0); eEarL.rotation.z = 1.2;
const eEarR = mesh(new THREE.ConeGeometry(0.028, 0.09, 8), elfSkin); eEarR.position.set(0.1, 0.34, 0); eEarR.rotation.z = -1.2;
const eBrim = mesh(new THREE.TorusGeometry(0.085, 0.024, 8, 20), elfWhite); eBrim.rotation.x = Math.PI / 2; eBrim.position.y = 0.395;
const eHat = mesh(new THREE.ConeGeometry(0.088, 0.22, 14), elfRed); eHat.position.set(0.015, 0.5, -0.01); eHat.rotation.z = -0.25;
const ePom = mesh(new THREE.SphereGeometry(0.03, 12, 10), elfWhite); ePom.position.set(0.045, 0.61, -0.015);
const eEyeL = mesh(new THREE.SphereGeometry(0.012, 8, 8), '#2b1d17'); eEyeL.position.set(-0.035, 0.345, 0.085);
const eEyeR = eEyeL.clone(); eEyeR.position.x = 0.035;
const eCheekL = mesh(new THREE.SphereGeometry(0.016, 8, 8), '#ff9fb0'); eCheekL.position.set(-0.055, 0.315, 0.075);
const eCheekR = eCheekL.clone(); eCheekR.position.x = 0.055;
const eNose = mesh(new THREE.SphereGeometry(0.014, 8, 8), '#ffb79a'); eNose.position.set(0, 0.325, 0.095);
const eArms = [-1, 1].map((sd) => {
  const a = mesh(new THREE.CapsuleGeometry(0.03, 0.09, 4, 8), elfRed); a.position.set(sd * 0.115, 0.15, 0.03); a.rotation.set(0.4, 0, sd * 0.5);
  const h = mesh(new THREE.SphereGeometry(0.028, 10, 8), elfWhite); h.position.set(sd * 0.145, 0.095, 0.065);
  return [a, h];
}).flat();
const eLegs = [-1, 1].map((sd) => {
  const l = mesh(new THREE.CapsuleGeometry(0.032, 0.1, 4, 8), '#3fa45a'); l.position.set(sd * 0.05, 0.04, 0.1); l.rotation.x = Math.PI / 2;
  const sh = mesh(new THREE.ConeGeometry(0.032, 0.09, 10), '#3fa45a'); sh.position.set(sd * 0.05, 0.06, 0.2); sh.rotation.x = 1.0;
  const bell = mesh(new THREE.SphereGeometry(0.015, 8, 8), '#ffd23f'); bell.position.set(sd * 0.05, 0.09, 0.245);
  return [l, sh, bell];
}).flat();
elf.add(eBody, eBelt, eBuckle, eCollar, eHead, eEarL, eEarR, eBrim, eHat, ePom, eEyeL, eEyeR, eCheekL, eCheekR, eNose, ...eArms, ...eLegs);
elf.position.set(0.3, 0.68, -0.5);
elf.rotation.y = -0.5;
bed.add(bedBase, ...legs, mattress, duvet, fold, pillow, headboard, elf);

// The blanket and elf in three poses: made (as the room starts), turned back (so she can get in)
// and tucked in (puffed up over her, elf cuddled up next to her head). All in bed-local units.
const POSES = {
  made: { dz: 0.38, dy: 0.6, sy: 1, sz: 1, fz: -0.3, fy: 0.64, tx: 0.3, ty: 0.68, tz: -0.5, try: -0.5, trx: 0 },
  open: { dz: 0.86, dy: 0.66, sy: 1.6, sz: 0.34, fz: 0.6, fy: 0.74, tx: 0.3, ty: 0.68, tz: -0.5, try: -0.5, trx: 0 },
  tucked: { dz: 0.38, dy: 0.83, sy: 3.4, sz: 1, fz: -0.34, fy: 1.07, tx: 0.47, ty: 0.62, tz: -0.62, try: -0.9, trx: -0.35 },
};
let pose = { ...POSES.made };
function setPose(p) {
  pose = p;
  duvet.position.set(0, p.dy, p.dz); duvet.scale.set(1, p.sy, p.sz);
  fold.position.set(0, p.fy, p.fz);
  elf.position.set(p.tx, p.ty, p.tz); elf.rotation.set(p.trx, p.try, 0);
}
function blendTo(target, dur) {
  const from = { ...pose };
  return tween(dur, (k) => {
    const p = {};
    for (const key in target) p[key] = from[key] + (target[key] - from[key]) * k;
    setPose(p);
  });
}

// floating Zzz while she sleeps
const zTex = canvasTex([128, 128], (g, w) => {
  g.font = 'bold 104px "Arial Rounded MT Bold", Arial, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 14; g.strokeStyle = '#ffffff'; g.lineJoin = 'round';
  g.strokeText('Z', w / 2, w / 2 + 6);
  g.fillStyle = '#8a6cd6'; g.fillText('Z', w / 2, w / 2 + 6);
});
const zzz = [0, 1, 2].map(() => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, transparent: true, depthWrite: false }));
  s.visible = false; s.renderOrder = 9;
  return s;
});
// a gentle little snore while she sleeps: a soft rumbly breath in, then a tiny whistly "pheww" out
function snore(ctx, out, t) {
  tone(ctx, out, t, { freq: 62, to: 78, type: 'sawtooth', gain: 0.09, attack: 0.55, hold: 0.25, decay: 0.45, filter: { type: 'lowpass', freq: 380, q: 4 } });
  noise(ctx, out, t, { gain: 0.035, attack: 0.55, hold: 0.25, decay: 0.45, filter: { type: 'bandpass', freq: 600, q: 1.5 } });
  tone(ctx, out, t + 1.45, { freq: 1050, to: 820, type: 'sine', gain: 0.035, attack: 0.15, hold: 0.25, decay: 0.45 });
  noise(ctx, out, t + 1.45, { gain: 0.03, attack: 0.15, hold: 0.2, decay: 0.5, filter: { type: 'bandpass', freq: 2200, q: 1 }, to: 1200 });
}
let stopSnore = null;

const NAP_SECONDS = 30; // she wakes up by herself after this long
let sleeping = false;
let asleepAt = 0; // wall-clock time she fell asleep (ms)
let zStart = 0;
let zOrigin = new THREE.Vector3();
onTick((dt, elapsed) => {
  if (!sleeping) { zzz.forEach((s) => { s.visible = false; }); return; }
  if (!zStart) zStart = elapsed;
  if (asleepAt && performance.now() - asleepAt > NAP_SECONDS * 1000) { asleepAt = 0; leaveStay(); }
  zzz.forEach((s, i) => {
    const t = ((elapsed - zStart) * 0.45 + i / 3) % 1;
    s.visible = true;
    s.position.set(zOrigin.x + t * 0.35 + Math.sin(t * 6 + i) * 0.05, zOrigin.y + t * 0.75, zOrigin.z + t * 0.12);
    s.scale.setScalar(0.12 + t * 0.16);
    s.material.opacity = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85;
  });
});

const badge = makeBadge((g) => {
  // crescent moon with a little star and z
  g.fillStyle = '#ffd23f';
  g.beginPath(); g.arc(-8, 6, 56, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,1)';
  g.beginPath(); g.arc(18, -14, 48, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#8a6cd6';
  g.font = 'bold 54px "Arial Rounded MT Bold", Arial, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('z', 36, -38);
  g.font = 'bold 36px "Arial Rounded MT Bold", Arial, sans-serif';
  g.fillText('z', 62, -72);
});

// half-size floor footprint for walking around it, relative to its position
const FOOTPRINT = { x: [-0.75, 0.75], z: [-1.18, 1.14] };
// where she lies, relative to the bed: feet toward the foot, head on the pillow, tipped back a little less than flat
const LIE = { x: 0, y: 0.77, z: 0.59, tilt: -1.42 };
const STAND_ON = { x: -0.05, y: 0.6, z: 0.3 };

/** Put the bed in a room with its head against the back wall, centred at (x, z). */
export function placeBed(parent, x, z) {
  bed.position.set(x, 0, z);
  parent.add(bed);
  addFootprint(bed.position, FOOTPRINT);
  zzz.forEach((s) => parent.add(s));
  const at = (p) => new THREE.Vector3(x + p.x, p.y, z + p.z);
  const spot = new THREE.Vector3(x - 1.05, 0, z + 0.6);
  const glow = makeGlow(parent, spot.x + 0.1, spot.z);
  const badgeY = 1.95;
  badge.position.set(x, badgeY, z + 0.1);
  parent.add(badge);
  const lie = at(LIE);
  const standOn = at(STAND_ON);
  zOrigin = new THREE.Vector3(x + 0.25, 1.25, lie.z - 1.25);
  registerStation({
    id: 'bed',
    spot,
    face: Math.PI / 2,
    stay: true,
    view: { pos: new THREE.Vector3(x - 1.6, 2.9, z + 2.6), target: new THREE.Vector3(x - 0.1, 0.75, z - 0.35) },
    targets: [bed],
    badge, glow, badgeY, phase: 2.4, pulseMat: hbMat,
    async arrive() {
      // turn the blanket back, hop up onto the bed facing the foot, then flop back onto the pillow
      await blendTo(POSES.open, 0.45);
      const p0 = girl.position.clone();
      const r0 = girl.rotation.y;
      await tween(0.6, (k) => {
        girl.position.lerpVectors(p0, standOn, k);
        girl.position.y = standOn.y * k + Math.sin(k * Math.PI) * 0.35;
        girl.rotation.y = r0 + (0 - r0) * k;
      });
      await tween(0.6, (k) => {
        girl.position.lerpVectors(standOn, lie, k);
        girl.position.y += Math.sin(k * Math.PI) * 0.12;
        girl.rotation.x = LIE.tilt * k;
      });
      await blendTo(POSES.tucked, 0.55);
      setEyesClosed(true);
      sleeping = true; zStart = 0; asleepAt = performance.now();
      stopSnore = loopSound(3.4, snore);
      burst(new THREE.Vector3(lie.x, 1.2, lie.z - 0.8), 18);
    },
    async leave() {
      // wake up, turn the blanket back, sit up, hop down, make the bed
      sleeping = false;
      if (stopSnore) { stopSnore(); stopSnore = null; }
      setEyesClosed(false);
      await blendTo(POSES.open, 0.45);
      await tween(0.55, (k) => {
        girl.position.lerpVectors(lie, standOn, k);
        girl.rotation.x = LIE.tilt * (1 - k);
      });
      girl.rotation.x = 0;
      await tween(0.6, (k) => {
        girl.position.lerpVectors(standOn, spot, k);
        girl.position.y = standOn.y * (1 - k) + Math.sin(k * Math.PI) * 0.3;
        girl.rotation.y = (Math.PI / 2) * k;
      });
      girl.position.y = 0;
      await wait(0.05);
      blendTo(POSES.made, 0.5);
    },
  });
}
