// Other children, like the ones in Mila's class. The girls have her own 3D body and face with other hair, eyes and
// clothes; the boys have a model of their own (boy.glb, made with Meshy like hers).
//
// buildChild(look) gives { root, update(dt, elapsed, handUp) }: a child sitting on a chair, with root on the seat.
// look = { boy, hair: colour id, eyes: colour or null for brown, skin: a tint, and for girls style, ribbon: hairstyle and its colour }
import * as THREE from 'three';
import { closedEyes } from '../family/chibi.js';
import { hairFor } from '../customize/hair.js';
import { dressParts } from '../customize/clothes.js';
import { shoeParts } from '../customize/shoes.js';
import { HAIR } from '../customize/catalog/hair.js';
import { HEAD_Y } from './girl.js';
import { onHead, readGlb, recolour, skeletonOf, turner } from './glb.js';
import { anotherBody, fabric, pictureMat, pieces, rest as herRest, tintMat } from './model.js';
import boyFile from './boy.glb';

const euler = new THREE.Euler();
const q = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(euler.set(x, y, z));

const waiting = [];
let ready = false;
const boyRead = readGlb(boyFile, () => { ready = true; waiting.forEach((o) => { o.visible = true; }); });
const boyBody = skeletonOf(boyRead);
const boyShapes = Object.fromEntries(boyRead.gltf.nodes.filter((n) => n.mesh !== undefined).map((n) => [n.name, boyRead.shapeOf(n.mesh)]));
const BOY_SIZE = 1.42; // his head as big as hers

// the brown of an eye is a much stronger colour than skin. x, y: the middle of the eye, r: how far around it
const iris = (x, y, r) => `smoothstep(0.62, 0.8, strong) * (1.0 - smoothstep(${(r * 0.85).toFixed(4)}, ${r.toFixed(4)}, distance(vec2(abs(vBody.x), vBody.y), vec2(${x}, ${y})))) * step(0.0, vBody.z)`;
const HAIR_ONLY = 'smoothstep(0.3, 0.42, strong) * (1.0 - smoothstep(0.24, 0.36, bright))';
const hairColour = (id) => (id === 'black' ? '#2b2226' : HAIR.colors.find((c) => c.id === id).color);

// There is a whole class of them, so what is mostly under a desk gets fewer triangles: every third column and second
// row of a shape that was made as a grid (skirts and shoes are), without its flat underside.
const thinned = new Map();
export function thin(g) {
  if (thinned.has(g)) return thinned.get(g);
  const uv = g.attributes.uv, ix = [];
  let n = 1;
  while (n < uv.count && uv.getY(n) === uv.getY(0)) n++; // points in a row
  const rows = Math.floor(uv.count / n) - 1;
  let out = g;
  if (n >= 37 && (n - 1) % 12 === 0 && rows >= 4) {
    const flip = g.index.getX(1) === 1; // which way round its triangles go
    for (let j = 0; j < rows; j += 2) for (let i = 0; i < n - 1; i += 3) {
      const a = j * n + i, b = Math.min(j + 2, rows) * n + i;
      if (flip) ix.push(a, a + 3, b + 3, a, b + 3, b); else ix.push(a, b, a + 3, b, b + 3, a + 3);
    }
    out = new THREE.BufferGeometry();
    Object.assign(out.attributes, g.attributes);
    out.morphAttributes = g.morphAttributes;
    out.setIndex(ix);
  }
  thinned.set(g, out);
  return out;
}

function dressGirl({ hair, style, ribbon, eyes, skin }) {
  const { model, bones, put } = anotherBody(), head = onHead(bones, herRest);
  const own = pictureMat({ color: skin }), face = pictureMat({ color: skin }), top = tintMat(0.372, { side: THREE.DoubleSide });
  if (eyes) recolour(face, 'girl-eyes', [{ colour: eyes, light: 0.12, where: iris(0.105, 1.055, 0.09) }]);
  const { strands, bits } = hairFor(style, hair, ribbon), dress = dressParts('school');
  fabric(top, dress.top);
  [[pieces.skin, own], [pieces.legs, own], [pieces.shirt, top], [pieces.tuck, top], [pieces.face, face], [pieces.hair, strands]].forEach(([piece, material]) => put(piece.geometry, material));
  put(pieces.under.geometry, new THREE.MeshLambertMaterial({ color: '#1f3a7a', emissive: '#1f3a7a', emissiveIntensity: 0.3 })).castShadow = false;
  [...dress.skirt, ...shoeParts('school', '#1c1c22')].forEach((p) => {
    const m = put(thin(p.geometry), p.material);
    m.castShadow = dress.skirt.includes(p);
    if (m.morphTargetInfluences) m.morphTargetInfluences[1] = 1; // the skirt lies over her lap and knees
  });
  bits.position.y = HEAD_Y;
  head.add(bits);
  return { model, bones, rest: herRest, turn: turner(bones, herRest), lids: put(pieces.lids.geometry, pieces.lids.material), size: 1, hips: 0.515, knees: 0.17 };
}
function dressBoy({ hair, eyes, skin }) {
  const { model, bones, put, turn } = boyBody.copy(), picture = { map: boyRead.picture, emissiveMap: boyRead.picture };
  model.visible = ready;
  if (!ready) waiting.push(model);
  const own = pictureMat({ ...picture, color: skin }), strands = pictureMat({ ...picture, side: THREE.DoubleSide });
  if (eyes) recolour(own, 'boy-eyes', [{ colour: eyes, light: 0.12, where: iris(0.0575, 0.679, 0.042) }]);
  if (hair !== 'brown') recolour(strands, 'boy-hair', [{ colour: hairColour(hair), light: 0.085, where: HAIR_ONLY }]);
  put(boyShapes.boy, own);
  put(boyShapes.hair, strands);
  return { model, bones, rest: boyBody.rest, turn, lids: put(boyShapes.lids, closedEyes), size: BOY_SIZE, hips: boyBody.rest.LeftUpLeg.pos.y - 0.045, knees: -0.03 };
}

export function buildChild({ skin = '#ffffff', ...look }) {
  const root = new THREE.Group(), { model, bones, rest, turn, lids, size, hips, knees } = (look.boy ? dressBoy : dressGirl)({ skin, ...look });
  root.scale.setScalar(1.08); // as big as Mila
  model.scale.setScalar(size);
  model.position.y = -hips * size; // on the seat
  root.add(model);
  lids.castShadow = false;

  // --- how they sit. knees: how far they are turned in
  bones.Hips.position.copy(rest.Hips.pos);
  ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck'].forEach((n) => turn(n, q()));
  const arm = (side, s, up, wave) => { // hand up: elbow out and bent, so the hand is beside the head and not behind it
    turn(`${side}Shoulder`, q(0, 0, -s * 0.12 + s * 0.2 * up));
    const rests = q(-0.75).multiply(q(0, 0, -s * 1.08)), raised = q(0, -s * 0.3, s * 0.35);
    turn(`${side}Arm`, rests.slerp(raised, up));
    turn(`${side}ForeArm`, q(0, -s * 0.4 * (1 - up), s * up * (0.95 + wave * 0.1)));
    turn(`${side}Hand`, q());
  };
  [['Right', -1], ['Left', 1]].forEach(([side, s]) => {
    turn(`${side}UpLeg`, q(-Math.PI / 2, 0, 0).premultiply(q(0, -s * knees, 0))); turn(`${side}Leg`, q(1.4)); turn(`${side}Foot`, q(0.17));
    arm(side, s, 0, 0);
  });

  const seed = Math.random() * 10;
  let blinkIn = 1 + Math.random() * 3, up = 0, moved = false;
  function update(dt, elapsed, handUp) {
    const goal = handUp ? 1 : 0;
    if (up !== goal) { up += (goal - up) * Math.min(1, dt * 6); if (Math.abs(goal - up) < 0.004) up = goal; }
    if (up || moved) arm('Right', -1, up, Math.sin(elapsed * 9));
    moved = up > 0;
    // look around a little, and at the board
    turn('Head', q(0, Math.sin(elapsed * 0.4 + seed) * 0.4, Math.sin(elapsed * 0.9 + seed) * 0.05));
    blinkIn -= dt;
    lids.visible = blinkIn < 0.12;
    if (blinkIn < 0) blinkIn = 2 + Math.random() * 3.5;
  }
  update(0, 0, false);
  return { root, update };
}
