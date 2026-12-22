// Her hair: the 3D hairstyles, hair colour, and the swing when she walks.
import * as THREE from 'three';
import { mat, mesh } from '../core/helpers.js';
import { onTick } from '../core/loop.js';
import { head, onHead, HEAD_R, isWalking } from '../girl/girl.js';
import { HAIR } from './catalog/hair.js';
import { look } from './look.js';

// own material (not from the cache) so its colour can change
const hairMat = new THREE.MeshStandardMaterial({ color: HAIR.colors[1].color, roughness: 0.55, side: THREE.DoubleSide });

// hair: cap tilted back, bangs and back volume are always there; each style adds its own pieces
const cap = mesh(new THREE.SphereGeometry(HEAD_R + 0.025, 40, 24, 0, Math.PI * 2, 0, 1.35), hairMat);
cap.rotation.x = -0.3;
cap.position.set(0, 0.01, -0.01);
head.add(cap);
const backHair = mesh(new THREE.SphereGeometry(HEAD_R + 0.02, 32, 24), hairMat);
backHair.scale.set(1.02, 1.0, 0.85);
backHair.position.set(0, -0.03, -0.07);
head.add(backHair);
[-0.17, -0.1, -0.035, 0.035, 0.1, 0.17].forEach((x, i) => {
  const b = onHead(x, 0.135 - Math.abs(x) * 0.3, 0.0);
  const bang = mesh(new THREE.SphereGeometry(0.085, 18, 12), hairMat);
  bang.scale.set(0.95, 0.8, 0.45);
  bang.position.copy(b.pos);
  bang.lookAt(b.pos.clone().add(b.normal));
  bang.rotateZ((i - 2.5) * 0.28);
  head.add(bang);
});
const hairStyles = { pigtails: new THREE.Group(), ponytail: new THREE.Group(), short: new THREE.Group(), long: new THREE.Group(), braid: new THREE.Group(), bun: new THREE.Group() };
Object.values(hairStyles).forEach((g) => head.add(g));
// short side locks over the ears (pigtails, short, long)
function sideLocks() {
  const g = new THREE.Group();
  [-1, 1].forEach((s) => {
    const b = onHead(s * 0.235, -0.02, -0.01);
    const lock = mesh(new THREE.SphereGeometry(0.07, 16, 12), hairMat);
    lock.scale.set(0.55, 1.5, 0.6);
    lock.position.copy(b.pos);
    g.add(lock);
  });
  return g;
}
// own material (not from the cache) so the ribbon colour can change
const bowMat = new THREE.MeshStandardMaterial({ color: HAIR.ribbons[0].color, roughness: 0.45 });
const bows = []; // every bow, hidden when she picks 'no ribbon'
function hairBow(x, y, z, s = 1) {
  const g = new THREE.Group();
  bows.push(g);
  const knot = mesh(new THREE.SphereGeometry(0.035, 12, 10), bowMat);
  const loopA = mesh(new THREE.SphereGeometry(0.055, 14, 10), bowMat); loopA.scale.set(0.5, 1, 1.2); loopA.position.z = 0.06;
  const loopB = loopA.clone(); loopB.position.z = -0.06;
  g.add(knot, loopA, loopB);
  g.position.set(x, y, z);
  g.scale.setScalar(s);
  return g;
}
// a little bow clipped above her left ear (short and long hair, which have no ties)
function hairClip() {
  const b = onHead(0.15, 0.17, 0.07);
  const clip = hairBow(0, 0, 0, 0.9);
  clip.position.copy(b.pos);
  clip.rotation.set(0.2, Math.PI / 2, -0.35);
  return clip;
}
// swinging bits (pigtails, ponytail, long hair) sway when she moves
const swingers = [];
// pigtails
hairStyles.pigtails.add(sideLocks());
[-1, 1].forEach((s) => {
  const tail = new THREE.Group();
  const t1 = mesh(new THREE.SphereGeometry(0.1, 20, 16), hairMat); t1.scale.set(0.9, 1.15, 0.9);
  const t2 = mesh(new THREE.SphereGeometry(0.075, 16, 12), hairMat); t2.position.set(s * 0.02, -0.15, 0); t2.scale.set(0.9, 1.2, 0.9);
  const t3 = mesh(new THREE.SphereGeometry(0.05, 14, 10), hairMat); t3.position.set(s * 0.035, -0.26, 0);
  tail.add(t1, t2, t3, hairBow(-s * 0.06, 0.06, 0));
  tail.position.set(s * 0.31, 0.02, -0.06);
  tail.rotation.z = s * 0.25;
  hairStyles.pigtails.add(tail);
  swingers.push({ obj: tail, axis: 'z', base: s * 0.25, amp: 0.12, phase: s });
});
let scrunchie;
let braidTie;
let bunTie;
let topBun;
// ponytail: tied high on the crown and flipping out to one side, so you can see it from the front
{
  const pony = new THREE.Group();
  scrunchie = mesh(new THREE.TorusGeometry(0.055, 0.028, 10, 20), bowMat);
  scrunchie.rotation.x = Math.PI / 2;
  const p1 = mesh(new THREE.SphereGeometry(0.1, 18, 14), hairMat); p1.position.set(0.03, -0.06, 0); p1.scale.set(1, 1.15, 1);
  const p2 = mesh(new THREE.SphereGeometry(0.09, 18, 14), hairMat); p2.position.set(0.07, -0.2, 0); p2.scale.set(0.95, 1.3, 0.95);
  const p3 = mesh(new THREE.SphereGeometry(0.07, 16, 12), hairMat); p3.position.set(0.08, -0.35, 0); p3.scale.set(0.9, 1.3, 0.9);
  const p4 = mesh(new THREE.SphereGeometry(0.045, 14, 10), hairMat); p4.position.set(0.06, -0.47, 0);
  const pBow = hairBow(0, 0.05, 0, 1.1);
  pBow.rotation.y = Math.PI / 2;
  pony.add(scrunchie, p1, p2, p3, p4, pBow);
  pony.position.set(0.16, 0.22, -0.14);
  pony.rotation.set(-0.25, 0, 0.55);
  hairStyles.ponytail.add(pony);
  swingers.push({ obj: pony, axis: 'z', base: 0.55, amp: 0.15, phase: 0 });
}
// short: a rounded bob that flares a little at the chin
{
  hairStyles.short.add(sideLocks());
  const bob = mesh(new THREE.SphereGeometry(HEAD_R + 0.04, 40, 20, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, 0.75, 1.35), hairMat);
  bob.scale.set(1.12, 1.0, 1.08);
  bob.position.set(0, -0.02, -0.02);
  hairStyles.short.add(bob);
  hairStyles.short.add(hairClip());
}
// long: flowing hair down the back, past the shoulders
{
  hairStyles.long.add(sideLocks());
  const flow = new THREE.Group();
  const backFall = mesh(new THREE.CapsuleGeometry(0.2, 0.32, 8, 20), hairMat);
  backFall.scale.set(1.35, 1, 0.5);
  backFall.position.set(0, -0.3, -0.17);
  flow.add(backFall);
  [-1, 1].forEach((s) => {
    // strands draped over the shoulders, in front
    const strand = mesh(new THREE.CapsuleGeometry(0.065, 0.36, 6, 14), hairMat);
    strand.scale.set(1, 1, 0.8);
    strand.position.set(s * 0.215, -0.28, 0.02);
    strand.rotation.set(-0.15, 0, s * 0.1);
    flow.add(strand);
  });
  hairStyles.long.add(flow);
  hairStyles.long.add(hairClip());
  swingers.push({ obj: flow, axis: 'x', base: 0, amp: 0.05, phase: 0 });
}
// braid: hair pulled back smooth, with one long thick plait down her back to the waist, tied with a bow
{
  const nape = mesh(new THREE.SphereGeometry(0.12, 18, 14), hairMat); // where the hair gathers
  nape.scale.set(1.1, 1, 0.8);
  nape.position.set(0, -0.1, -0.2);
  hairStyles.braid.add(nape);
  const braid = new THREE.Group();
  braid.position.set(0, -0.14, -0.24);
  const N = 10, step = 0.075;
  for (let k = 0; k < N; k++) {
    const r = 0.068 - k * 0.0028; // tapers a little towards the end
    const side = k % 2 ? 1 : -1;
    const lobe = mesh(new THREE.SphereGeometry(r, 12, 10), hairMat);
    lobe.scale.set(1.05, 0.85, 0.8);
    lobe.position.set(side * r * 0.45, -k * step, -k * 0.006);
    lobe.rotation.z = side * 0.55;
    braid.add(lobe);
  }
  const endY = -(N - 1) * step - 0.06;
  const tie = mesh(new THREE.TorusGeometry(0.03, 0.014, 8, 16), bowMat);
  tie.rotation.x = Math.PI / 2;
  tie.position.set(0, endY, -0.06);
  const tuft = mesh(new THREE.ConeGeometry(0.04, 0.11, 10), hairMat);
  tuft.position.set(0, endY - 0.07, -0.06);
  tuft.rotation.x = Math.PI;
  const tieBow = hairBow(0, endY, -0.09, 0.8);
  tieBow.rotation.y = Math.PI / 2;
  braid.add(tie, tuft, tieBow);
  braid.rotation.x = 0.12; // hangs a little away from her back
  hairStyles.braid.add(braid);
  braidTie = tie;
  swingers.push({ obj: braid, axis: 'z', base: 0, amp: 0.08, phase: 0.5 });
}
// bun: hair swept up into a round twisted bun on top of her head, with a ribbon round it and a bow in front
{
  const bun = new THREE.Group();
  const R = 0.12;
  const ball = mesh(new THREE.SphereGeometry(R, 24, 18), hairMat);
  ball.scale.y = 0.88;
  // one strand, mostly sunk into the ball, coiled from the bottom of the bun up to the top
  const coil = [];
  const C = R - 0.018;
  const TURNS = 2.6, STEPS = 48;
  for (let k = 0; k <= STEPS; k++) {
    const t = k / STEPS;
    const up = -0.4 + t * 1.9; // angle above the middle of the bun
    const a = t * TURNS * Math.PI * 2;
    coil.push(new THREE.Vector3(Math.cos(a) * Math.cos(up) * C, Math.sin(up) * C * 0.88, Math.sin(a) * Math.cos(up) * C));
  }
  const strand = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 72, 0.03, 8), hairMat);
  bunTie = mesh(new THREE.TorusGeometry(0.095, 0.022, 10, 28), bowMat);
  bunTie.rotation.x = Math.PI / 2;
  bunTie.position.y = -0.07;
  const bunBow = hairBow(0, -0.055, 0.12, 0.8);
  bunBow.rotation.y = Math.PI / 2;
  bun.add(ball, strand, bunTie, bunBow);
  bun.position.set(0, 0.35, -0.07);
  bun.rotation.x = -0.18; // sits a little towards the back
  hairStyles.bun.add(sideLocks(), bun);
  topBun = bun;
}
/** Tuck the bun away while she wears a hat, so it doesn't poke through. */
export function tuckBun(tucked) { topBun.visible = !tucked; }
export function applyHair() {
  const style = HAIR.styles[look.hair] || HAIR.styles[0];
  Object.entries(hairStyles).forEach(([id, g]) => { g.visible = id === style.id; });
  hairMat.color.set((HAIR.colors[look.hairColor] || HAIR.colors[1]).color);
  const ribbon = (HAIR.ribbons[look.ribbon] || HAIR.ribbons[0]).color;
  bows.forEach((b) => { b.visible = !!ribbon; });
  scrunchie.material = ribbon ? bowMat : hairMat; // no ribbon: a hair tie the colour of her hair
  braidTie.material = ribbon ? bowMat : hairMat;
  bunTie.material = ribbon ? bowMat : hairMat;
  if (ribbon) bowMat.color.set(ribbon);
}

// swinging hair
onTick((dt, elapsed) => {
  const walking = isWalking();
  const swingSpeed = walking ? 9 : 1.6;
  swingers.forEach((sw) => {
    const amp = walking ? sw.amp : sw.amp * 0.25;
    sw.obj.rotation[sw.axis] = sw.base + Math.sin(elapsed * swingSpeed + sw.phase) * amp;
  });
});
