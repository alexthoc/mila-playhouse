// Autumn and Melody, the two dolls from the mall's toy shop (mall/shops/toys/). They cost 0 coins: Mila still buys
// them, and from then on they live in the toy box at home (objects/toy-box.js) and she can carry them (objects/carry.js).
// They have Mila's own 3D body and face, small, with other hair and clothes.
import * as THREE from 'three';
import { canvasTex, mat, mesh, starPath } from '../core/helpers.js';
import { hairFor } from '../customize/hair.js';
import { dressParts } from '../customize/clothes.js';
import { shoeParts } from '../customize/shoes.js';
import { HEAD_Y } from '../girl/girl.js';
import { onHead, recolour, turner } from '../girl/glb.js';
import { thin } from '../girl/child.js';
import { anotherBody, fabric, loose, pictureMat, pieces, rest, tint, tintMat } from '../girl/model.js';

const SIZE = 0.31; // of Mila
const HAZEL = '#8f5a34', ROSE = '#e3a597', FUR = '#e2b0b2';
const PINK = '#f0349a', PURPLE = '#9a5fdc', SILVER = '#b4bccd', TRIM = '#ee2f6e';

const euler = new THREE.Euler();
const q = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(euler.set(x, y, z));
const plain = (color, glow = 0.42) => new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: glow, side: THREE.DoubleSide });
const cloth = (map) => new THREE.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.4, side: THREE.DoubleSide });

// ---- what they wear
/** Shiny cloth: soft light streaks from top to bottom. */
const shine = (base, light, dark) => canvasTex([256, 64], (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) {
    const x = i * 64, s = g.createLinearGradient(x, 0, x + 64, 0);
    s.addColorStop(0, dark); s.addColorStop(0.45, light); s.addColorStop(1, dark);
    g.fillStyle = s; g.fillRect(x, 0, 64, h);
  }
});
const starry = () => canvasTex([512, 256], (g, w, h) => {
  g.fillStyle = '#8a35c4'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#f3e6ff';
  for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) starPath(g, x * 64 + (y % 2 ? 48 : 16), y * 51 + 26, 9 + ((x + y * 2) % 3) * 5);
});
const TOPS = {
  autumn: () => canvasTex([256, 256], (g, w, h) => { // a soft fur vest
    g.fillStyle = FUR; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? 'rgba(255,232,230,.5)' : 'rgba(178,118,124,.3)'; g.fillRect((i * 83.7) % w, (i * 47.3) % h, 3, 8); }
    g.fillStyle = 'rgba(150,90,98,.55)'; g.fillRect(w / 2 - 2, 0, 4, h);
  }),
  melody: () => canvasTex([512, 512], (g, w, h) => { // a silver jacket with a zip
    g.fillStyle = SILVER; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.5)' : 'rgba(140,150,175,.22)'; g.beginPath(); g.ellipse((i * 149) % w, (i * 83) % h, 9, 60, (i % 5) * 0.3 - 0.6, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#8b93a8'; g.fillRect(w / 2 - 4, 0, 8, h);
    g.fillStyle = '#5fc3ee'; starPath(g, w * 0.36, h * 0.3, 40); // a star on one side, pink headphones on the other
    g.strokeStyle = TRIM; g.lineWidth = 9; g.beginPath(); g.arc(w * 0.64, h * 0.38, 30, Math.PI, 0); g.stroke();
    g.fillStyle = TRIM; g.fillRect(w * 0.64 - 40, h * 0.38, 18, 32); g.fillRect(w * 0.64 + 22, h * 0.38, 18, 32);
  }),
};

// ---- their pictures on the panel buttons
const FACE = (eyes, mouth) => `<circle cx="50" cy="52" r="27" fill="#f9cfae"/><ellipse cx="39" cy="54" rx="5" ry="6.5" fill="${eyes}"/><ellipse cx="61" cy="54" rx="5" ry="6.5" fill="${eyes}"/><circle cx="39" cy="55" r="3" fill="#2a1b2e"/><circle cx="61" cy="55" r="3" fill="#2a1b2e"/><circle cx="40.5" cy="52" r="1.6" fill="#fff"/><circle cx="62.5" cy="52" r="1.6" fill="#fff"/><circle cx="31" cy="64" r="4" fill="#ff9fb0" opacity=".6"/><circle cx="69" cy="64" r="4" fill="#ff9fb0" opacity=".6"/><path d="M45 67 Q50 72 55 67" stroke="${mouth}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
const AUTUMN_SVG = `<svg viewBox="0 0 100 100"><path d="M50 14 Q16 14 16 48 Q8 62 12 78 Q22 90 32 78 L68 78 Q78 90 88 78 Q92 62 84 48 Q84 14 50 14Z" fill="#96592b"/><path d="M27 100 Q28 79 50 79 Q72 79 73 100Z" fill="${FUR}"/><path d="M50 80 V100" stroke="#b9797f" stroke-width="2"/>${FACE('#5f9fe0', '#c25a62')}<path d="M22 52 Q22 24 50 22 Q78 24 78 52 Q72 38 56 32 Q40 42 22 52Z" fill="${HAZEL}"/><path d="M20 38 Q26 14 50 13 Q74 14 80 38" fill="none" stroke="#e39b8b" stroke-width="6" stroke-linecap="round"/><path d="M50 13 L36 3 Q32 12 36 20Z M50 13 L64 3 Q68 12 64 20Z" fill="#e39b8b"/><circle cx="50" cy="13" r="4.5" fill="#c97c6c"/><g fill="#fff" fill-opacity=".2" stroke="#8f9be6" stroke-width="3.5"><circle cx="38" cy="54" r="10.5"/><circle cx="62" cy="54" r="10.5"/></g><path d="M48.5 53 H51.5 M27 52 L23 50 M73 52 L77 50" stroke="#8f9be6" stroke-width="3.5" stroke-linecap="round"/></svg>`;
const MELODY_SVG = `<svg viewBox="0 0 100 100"><path d="M50 14 Q17 14 17 48 L12 96 H42 L50 60Z" fill="#7d45c4"/><path d="M50 14 Q83 14 83 48 L88 96 H58 L50 60Z" fill="#cf1f7e"/><path d="M27 100 Q28 79 50 79 Q72 79 73 100Z" fill="#cdd3e0"/><path d="M50 80 V100" stroke="#8b93a8" stroke-width="2.5"/>${FACE('#9a6a35', '#c2267a')}<path d="M50 20 Q22 22 21 56 Q30 52 38 40 Q46 32 50 22Z" fill="${PURPLE}"/><path d="M50 20 Q78 22 79 56 Q70 52 62 40 Q54 32 50 22Z" fill="${PINK}"/><path d="M22 50 Q16 72 20 96 H30 Q24 74 27 54Z" fill="${PURPLE}"/><path d="M78 50 Q84 72 80 96 H70 Q76 74 73 54Z" fill="${PINK}"/><circle cx="21" cy="30" r="7" fill="#9a7be0"/><circle cx="33" cy="18" r="7.5" fill="#ff8fc0"/><circle cx="50" cy="12" r="8" fill="${TRIM}"/><circle cx="67" cy="18" r="7.5" fill="#8fd4f2"/><circle cx="79" cy="30" r="7" fill="#b79af0"/></svg>`;

// How she holds one. carry: in her right hand while she walks (carry.js). show: in both hands in the shop.
const hold = { carry: { position: [-0.06, -0.34, 0.06], rotation: [0.35, 0, 0.18] }, show: { position: [0, 0.62, 0.4], rotation: [0, 0, 0] } };
/** Saved as bought under 'toys:autumn' and 'toys:melody': never change those, or she loses them. */
export const DOLLS = [
  { list: 'toys', id: 'autumn', name: 'Autumn', color: '#f2c3b4', price: 0, svg: AUTUMN_SVG, hold, model: () => dollModel('autumn') },
  { list: 'toys', id: 'melody', name: 'Melody', color: '#c9a4f5', price: 0, svg: MELODY_SVG, hold, model: () => dollModel('melody') },
];

// ---- small things, measured from the middle of the head or on the body
const ball = new THREE.SphereGeometry(1, 14, 10);
function dot(to, r, material, x, y, z) { const m = mesh(ball, material); m.scale.setScalar(r); m.position.set(x, y, z); to.add(m); return m; }
const bowShape = loose('bows').translate(-0.015, -0.03, 0);
function bow(to, material, s, x, y, z) { const m = mesh(bowShape, material); m.scale.setScalar(s); m.position.set(x, y, z); to.add(m); return m; }
const tailShape = loose('tails');
function lock(to, material, at, scale, turn) { const m = mesh(tailShape, material); m.position.set(...at); m.scale.set(...scale); m.rotation.set(...turn); to.add(m); }
/** Four locks side by side down her back. strands(side): the material on that side of her. */
function downHerBack(to, strands, long) {
  [[-0.13, 1], [-0.035, 1], [0.035, -1], [0.13, -1]].forEach(([x, s], i) => lock(to, strands(-s), [x, 0.02, i % 3 ? -0.15 : -0.12], [0.8, long, 0.8], [0.05, i % 3 ? Math.PI / 2 : s > 0 ? 2.2 : 0.9, 0]));
}
/** A band over her hair, from ear to ear. */
const BAND = { r: 0.275, y: -0.005, z: 0.0, tilt: -0.12 };
function hairband(to, material, thick) {
  const m = mesh(new THREE.TorusGeometry(BAND.r, thick, 10, 40, Math.PI), material);
  m.position.set(0, BAND.y, BAND.z); m.rotation.x = BAND.tilt;
  to.add(m);
}
const onBand = (a, out) => new THREE.Vector3(Math.sin(a) * (BAND.r + out), Math.cos(a) * (BAND.r + out), 0).applyEuler(new THREE.Euler(BAND.tilt)).add(new THREE.Vector3(0, BAND.y, BAND.z));

const DRESS = {
  autumn(head, chest, strands) {
    const rose = mat(ROSE, { roughness: 0.35, metalness: 0.25, emissive: ROSE, emissiveIntensity: 0.25 });
    tint(strands, HAZEL);
    [-1, 1].forEach((s) => { // big soft waves on both sides
      const turn = s < 0 ? Math.PI : 0;
      lock(head, strands, [s * 0.17, -0.01, 0.02], [0.85, 1.15, 0.9], [0, turn + s * -0.35, 0]);
      lock(head, strands, [s * 0.13, -0.02, -0.1], [0.9, 1.2, 0.9], [0, turn + s * 0.5, 0]);
    });
    downHerBack(head, () => strands, 1.05);
    hairband(head, rose, 0.022);
    const top = onBand(0.1, 0.03);
    const knot = tintMat(0.345, { side: THREE.DoubleSide });
    tint(knot, ROSE);
    bow(head, knot, 1.05, top.x, top.y, top.z + 0.02);
    // round glasses
    const frame = mat('#a9b4ea', { roughness: 0.3, emissive: '#8f9be0', emissiveIntensity: 0.3 });
    const glass = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.14, depthWrite: false });
    [-1, 1].forEach((s) => {
      const ring = new THREE.Group();
      ring.add(mesh(new THREE.TorusGeometry(0.078, 0.0105, 10, 32), frame));
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.075, 28), glass);
      ring.add(lens);
      ring.position.set(s * 0.102, 1.052 - HEAD_Y, 0.222); ring.rotation.y = s * 0.3;
      const side = mesh(new THREE.CapsuleGeometry(0.0085, 0.13, 4, 8), frame);
      side.position.set(s * 0.198, 1.06 - HEAD_Y, 0.13); side.rotation.x = Math.PI / 2; side.rotation.z = s * -0.25;
      head.add(ring, side);
      const shiny = plain(ROSE); // the two bows on her vest
      [-1, 1].forEach((e) => { const wing = mesh(new THREE.ConeGeometry(0.018, 0.034, 8), shiny); wing.position.set(s * 0.062 + e * 0.017, 0.655, 0.132); wing.rotation.z = e * Math.PI / 2; wing.scale.z = 0.5; chest.add(wing); });
      dot(chest, 0.009, shiny, s * 0.062, 0.655, 0.137);
    });
    const bridge = mesh(new THREE.CapsuleGeometry(0.0095, 0.03, 4, 8), frame);
    bridge.position.set(0, 1.06 - HEAD_Y, 0.246); bridge.rotation.z = Math.PI / 2;
    head.add(bridge);
  },
  melody(head, chest, strands) {
    tint(strands, '#ffffff'); // its colours are painted on the shape: see twoColours()
    const sides = [[-1, PURPLE], [1, PINK]].map(([s, colour]) => {
      const own = tintMat(0.057, { side: THREE.DoubleSide });
      tint(own, colour);
      return [s, own];
    });
    sides.forEach(([s, own]) => { // long and straight, over her shoulders and down her back
      const turn = s < 0 ? Math.PI : 0;
      lock(head, own, [s * 0.16, 0.0, 0.05], [0.5, 1.6, 0.6], [0, turn, 0]);
      lock(head, own, [s * 0.15, 0.0, -0.06], [0.6, 1.65, 0.8], [0, turn, 0]);
    });
    downHerBack(head, (s) => sides.find(([side]) => side === s)[1], 1.6);
    hairband(head, plain('#7a49c9'), 0.014);
    const poms = ['#9a7be0', '#ff8fc0', '#8fd4f2', TRIM, '#b79af0', '#ff8fc0', '#8fd4f2'];
    poms.forEach((c, i) => { const p = onBand((i - 3) * 0.3, 0.035); dot(head, 0.05, plain(c), p.x, p.y, p.z); });
    [['#ff8fc0', 0.085, 0.655, 0.118], [TRIM, -0.08, 0.655, 0.118]].forEach(([c, x, y, z]) => dot(chest, 0.018, plain(c), x, y, z));
  },
};

const iris = 'smoothstep(0.62, 0.8, strong) * (1.0 - smoothstep(0.0765, 0.09, distance(vec2(abs(vBody.x), vBody.y), vec2(0.105, 1.055)))) * step(0.0, vBody.z)';
const between = (a, b) => `step(${a.toFixed(3)}, abs(vBody.x)) * step(abs(vBody.x), ${b.toFixed(3)})`;
/** Her hair in two colours, parted in the middle. */
function twoColours(shape) {
  const g = shape.clone(), p = g.attributes.position, left = new THREE.Color(PINK), right = new THREE.Color(PURPLE), out = [];
  for (let i = 0; i < p.count; i++) out.push(...(p.getX(i) > 0 ? left : right).toArray());
  g.setAttribute('color', new THREE.Float32BufferAttribute(out, 3));
  return g;
}

const LOOK = {
  autumn: { sleeve: '#fbf8ff', cuff: '#fbf8ff', eyes: '#5f9fe0', skirt: () => shine(ROSE, '#ffd9cc', '#cf8a7c'), sash: ROSE, shoes: ['flat', '#d98f80'] },
  melody: { sleeve: SILVER, cuff: TRIM, eyes: null, skirt: starry, sash: TRIM, shoes: ['sneaker', '#c6ccd9'] },
};

/** A doll in 3D, `SIZE` times Mila: 0,0,0 is the middle of her waist, she stands upright and looks to +z. */
export function dollModel(id) {
  const look = LOOK[id], root = new THREE.Group(), { model, bones, put } = anotherBody();
  const own = pictureMat(), face = pictureMat(), top = tintMat(0.372, { side: THREE.DoubleSide }), two = id === 'melody';
  const wrist = Math.abs(rest.RightHand.pos.x) - 0.015;
  recolour(own, 'doll-arms', [{ colour: look.sleeve, where: between(0.1, wrist - 0.025) }, { colour: look.cuff, where: between(wrist - 0.025, wrist) }]);
  if (look.eyes) recolour(face, 'girl-eyes', [{ colour: look.eyes, light: 0.12, where: iris }]);
  const strands = tintMat(0.057, { side: THREE.DoubleSide, vertexColors: two });
  if (two) strands.customProgramCacheKey = () => 'doll-hair-two';
  fabric(top, TOPS[id]());

  put(pieces.face.geometry, face);
  put(pieces.skin.geometry, own);
  put(pieces.legs.geometry, pictureMat());
  put(pieces.hair.geometry, strands).geometry = two ? twoColours(pieces.hair.geometry) : pieces.hair.geometry;
  [pieces.shirt, pieces.tuck].forEach((p) => put(p.geometry, top));
  put(pieces.under.geometry, plain(look.sash));
  const [skirt, sash] = dressParts('sunflower').skirt, map = look.skirt();
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 1);
  put(thin(skirt.geometry), cloth(map));
  put(sash.geometry, plain(look.sash));
  if (look.shoes[0] === 'sneaker') { const m = tintMat(0.27, { only: true }); tint(m, look.shoes[1]); put(pieces.shoes.geometry, m); }
  else shoeParts(...look.shoes).forEach((p) => put(thin(p.geometry), p.material));

  // arms down and a little out, like a doll
  const turn = turner(bones, rest);
  ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'].forEach((n) => turn(n, q()));
  [['Right', -1], ['Left', 1]].forEach(([side, s]) => {
    turn(`${side}Shoulder`, q(0, 0, -s * 0.1)); turn(`${side}Arm`, q(0, 0, -s * 0.95)); turn(`${side}ForeArm`, q(0, -s * 0.15, 0)); turn(`${side}Hand`, q());
  });
  const head = onHead(bones, rest), onHer = new THREE.Group(), chest = new THREE.Group();
  onHer.position.y = HEAD_Y;
  head.add(onHer);
  model.add(chest);
  DRESS[id](onHer, chest, strands);
  model.position.y = -0.58;
  const small = new THREE.Group();
  small.scale.setScalar(SIZE);
  small.add(model);
  root.add(small);
  const shadows = [pieces.face, pieces.hair, pieces.tuck].map((p) => p.geometry); // the rest is too small to matter
  root.traverse((o) => { if (o.isMesh) o.castShadow = shadows.includes(o.geometry); });
  return root;
}
