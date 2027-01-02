// Her hair: the 3D hairstyles, hair colour, and the swing when she walks.
import * as THREE from 'three';
import { mesh } from '../core/helpers.js';
import { onTick } from '../core/loop.js';
import { head, isWalking } from '../girl/girl.js';
import { pieces, loose, tintMat, tint } from '../girl/model.js';
import { HAIR } from './catalog/hair.js';
import { look } from './look.js';

// own material (not from the cache) so its colour can change
const hairMat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissiveIntensity: 0.42 });

// Her fringe, the hair on her head, the pigtails and their bows are pieces of her 3D model. The other styles keep the
// fringe and add their own bits here, measured from the middle of her head.
const drawnHair = pieces.hair.material = pieces.tails.material = tintMat(0.057, { side: THREE.DoubleSide });
const drawnBows = pieces.bows.material = tintMat(0.345, { side: THREE.DoubleSide });
const hairStyles = { pigtails: new THREE.Group(), ponytail: new THREE.Group(), short: new THREE.Group(), long: new THREE.Group(), braid: new THREE.Group(), bun: new THREE.Group(), shortbraid: new THREE.Group() };
Object.values(hairStyles).forEach((g) => head.add(g));
// own material (not from the cache) so the ribbon colour can change
const bowMat = new THREE.MeshLambertMaterial({ emissiveIntensity: 0.42 });
const bows = []; // every bow, hidden when she picks 'no ribbon'
const bowShape = loose('bows').translate(-0.015, -0.03, 0);
function hairBow(x, y, z, s = 1) {
  const g = new THREE.Group();
  bows.push(g);
  g.add(mesh(bowShape, drawnBows));
  g.position.set(x, y, z);
  g.scale.setScalar(s * 0.75);
  return g;
}
// a little bow clipped above her left ear (short and long hair, which have no ties)
function hairClip() {
  const clip = hairBow(0, 0, 0, 0.9);
  clip.position.set(0.19, 0.12, 0.1);
  clip.rotation.set(0, 0.5, -0.2);
  clip.scale.setScalar(0.5);
  return clip;
}
// swinging bits (pigtails, ponytail, long hair) sway when she moves
const swingers = [];
const tailShape = loose('tails');
let scrunchie;
let braidTie;
const shortBraidTies = [];
let bunTie;
let topBun;
// ponytail: tied high on the crown and flipping out to one side, so you can see it from the front
{
  const pony = new THREE.Group();
  scrunchie = mesh(new THREE.TorusGeometry(0.055, 0.028, 10, 20), bowMat);
  scrunchie.rotation.x = Math.PI / 2;
  const tail = mesh(tailShape, drawnHair);
  tail.scale.set(1.1, 1.25, 1.1);
  tail.rotation.y = 0.7; // out to the side and back
  pony.add(scrunchie, tail, hairBow(0.02, 0.02, 0.03, 1.1));
  pony.position.set(0.1, 0.2, -0.13);
  hairStyles.ponytail.add(pony);
  swingers.push({ obj: pony, axis: 'z', base: 0, amp: 0.15, phase: 0 });
}
// short: a rounded bob that flares a little at the chin
{
  const bob = mesh(new THREE.SphereGeometry(0.25, 40, 20, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, 0.75, 1.35), hairMat);
  bob.scale.set(1.12, 1.0, 1.08);
  bob.position.set(0, -0.02, -0.02);
  hairStyles.short.add(bob);
  hairStyles.short.add(hairClip());
}
// long: flowing hair down the back, past the shoulders
{
  const flow = new THREE.Group();
  // the pigtail shape again: four side by side down her back, and a slim one over each shoulder
  [[-0.13, 1], [-0.04, 1], [0.04, -1], [0.13, -1]].forEach(([x, s], i) => {
    const lock = mesh(tailShape, drawnHair);
    lock.scale.set(0.8, 1.45, 0.8);
    lock.position.set(x, 0.02, -0.12 - (i % 3 ? 0.03 : 0));
    lock.rotation.set(0.05, s > 0 ? 2.2 : 0.9, 0);
    flow.add(lock);
  });
  [-1, 1].forEach((s) => {
    const strand = mesh(tailShape, drawnHair);
    strand.scale.set(0.42, 1.3, 0.5);
    strand.position.set(s * 0.16, -0.02, 0.01);
    if (s < 0) strand.rotation.y = Math.PI;
    flow.add(strand);
  });
  hairStyles.long.add(flow);
  hairStyles.long.add(hairClip());
  swingers.push({ obj: flow, axis: 'x', base: 0, amp: 0.05, phase: 0 });
}
// braid: hair pulled back smooth, with one long thick plait down her back to the waist, tied with a bow
{
  const nape = mesh(new THREE.SphereGeometry(0.095, 18, 14), hairMat); // where the hair gathers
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
  tieBow.rotation.y = Math.PI;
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
  bun.add(ball, strand, bunTie, bunBow);
  bun.position.set(0, 0.3, -0.07);
  bun.rotation.x = -0.18; // sits a little towards the back
  hairStyles.bun.add(bun);
  topBun = bun;
}
// short braid: starts high on the back of her head and ends at her upper back, with a band at the top and a bow at the end
{
  const braid = new THREE.Group();
  braid.position.set(0, 0.12, -0.235);
  const knot = mesh(new THREE.SphereGeometry(0.07, 18, 14), hairMat); // where the hair gathers
  knot.scale.z = 0.8;
  const band = mesh(new THREE.TorusGeometry(0.064, 0.02, 10, 24), bowMat);
  band.position.set(0, -0.005, -0.045);
  band.rotation.x = 0.75;
  braid.add(knot, band);
  // out over the curve of her head, then down and a little in towards her back
  const path = new THREE.CatmullRomCurve3([[-0.055, -0.085], [-0.16, -0.105], [-0.28, -0.085], [-0.395, -0.045]].map(([y, z]) => new THREE.Vector3(0, y, z)));
  const N = 10;
  for (let k = 0; k < N; k++) {
    const r = 0.064 - k * 0.0024; // tapers a little towards the end
    const side = k % 2 ? 1 : -1;
    const lobe = mesh(new THREE.SphereGeometry(r, 12, 10), hairMat);
    lobe.scale.set(1.15, 0.72, 0.85);
    lobe.position.copy(path.getPointAt(k / (N - 1)));
    lobe.position.x = side * r * 0.5;
    lobe.rotation.z = side * 0.65;
    braid.add(lobe);
  }
  const end = new THREE.Group();
  end.position.set(0, -0.43, -0.035);
  const tie = mesh(new THREE.TorusGeometry(0.028, 0.014, 8, 16), bowMat);
  tie.rotation.x = Math.PI / 2;
  const tuft = mesh(new THREE.SphereGeometry(0.04, 12, 10), hairMat);
  tuft.scale.set(0.9, 1.4, 0.8);
  tuft.position.y = -0.045;
  const endBow = hairBow(0, 0, -0.035, 0.75);
  endBow.rotation.y = Math.PI;
  end.add(tie, tuft, endBow);
  braid.add(end);
  hairStyles.shortbraid.add(braid);
  shortBraidTies.push(band, tie);
  swingers.push({ obj: braid, axis: 'z', base: 0, amp: 0.1, phase: 0.5 });
}
// each colour: for the strands of her picture (null: as in the picture), and for the plain bits
const shades = (colour) => [colour.id === 'brown' ? null : colour.id === 'black' ? '#453a44' : colour.color, new THREE.Color({ brown: '#5c3c2a', black: '#3b323a' }[colour.id] || colour.color).multiplyScalar(0.92)];
/**
 * A hairstyle for another child, in the colour with this id: { strands: the material for the hair on the head,
 * bits: the rest of the style, measured from the middle of the head }. ribbon: the colour of its ties and bows.
 */
export function hairFor(style, colourId, ribbon) {
  const [drawn, plain] = shades(HAIR.colors.find((c) => c.id === colourId));
  const strands = tintMat(0.057, { side: THREE.DoubleSide }), ties = tintMat(0.345, { side: THREE.DoubleSide });
  tint(strands, drawn);
  tint(ties, ribbon);
  const flat = hairMat.clone(), band = bowMat.clone();
  flat.color.copy(plain); flat.emissive.copy(plain);
  band.color.set(ribbon); band.emissive.set(ribbon);
  const own = new Map([[drawnHair, strands], [drawnBows, ties], [hairMat, flat], [bowMat, band]]);
  const bits = hairStyles[style].clone(true);
  bits.visible = true;
  bits.traverse((o) => { if (o.isMesh) o.material = own.get(o.material) || o.material; o.visible = true; });
  return { strands, bits };
}
/** Tuck the bun away while she wears a hat, so it doesn't poke through. */
export function tuckBun(tucked) { topBun.visible = !tucked; }
export function applyHair() {
  const style = HAIR.styles[look.hair] || HAIR.styles[0];
  Object.entries(hairStyles).forEach(([id, g]) => { g.visible = id === style.id; });
  const colour = (HAIR.colors[look.hairColor] || HAIR.colors[1]);
  const [drawn, plain] = shades(colour);
  hairMat.color.copy(plain);
  hairMat.emissive.copy(plain);
  tint(drawnHair, drawn);
  pieces.tails.visible = style.id === 'pigtails';
  const ribbon = (HAIR.ribbons[look.ribbon] || HAIR.ribbons[0]).color;
  bows.forEach((b) => { b.visible = !!ribbon; });
  pieces.bows.visible = !!ribbon && style.id === 'pigtails';
  if (ribbon) tint(drawnBows, look.ribbon === 0 ? null : ribbon); // the first is the pink in her picture
  scrunchie.material = ribbon ? bowMat : hairMat; // no ribbon: a hair tie the colour of her hair
  braidTie.material = ribbon ? bowMat : hairMat;
  bunTie.material = ribbon ? bowMat : hairMat;
  shortBraidTies.forEach((t) => { t.material = ribbon ? bowMat : hairMat; });
  if (ribbon) { bowMat.color.set(ribbon); bowMat.emissive.set(ribbon); }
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
