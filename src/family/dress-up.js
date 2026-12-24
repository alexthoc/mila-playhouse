// Other grown-ups made from Mom's and Dad's 3D models: other hair, other clothes colours, other eyes. The teacher is one,
// and the shopkeepers at the mall. Both give back what chibi.js does: { root, update }.
//
// likeMom({ name, hair, style, tie, dress, flowers, apron, eyes })  style: 'ponytail', 'bun' or 'long' (tie: its band)
// likeDad({ name, hair, shirt, trousers, shoes, braces, apron, eyes, hat })  hat: meshes, 0,0,0 is the top of his head
// Everything is a colour; what you leave out stays as Mom or Dad has it. name: its own for each look.
import * as THREE from 'three';
import { mesh } from '../core/helpers.js';
import { loose, tint, tintMat } from '../girl/model.js';
import { dadModel, momModel } from './index.js';

const { smoothstep } = THREE.MathUtils;
const plain = (color) => new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.42 });
// where things are, in the sizes of the two model files (for recolour() in girl/glb.js)
const iris = (x, y, rx, ry) => `(1.0 - smoothstep(0.85, 1.0, length(vec2((abs(vBody.x) - ${x}) / ${rx}, (vBody.y - ${y}) / ${ry})))) * step(0.03, vBody.z) * smoothstep(0.45, 0.7, strong) * smoothstep(0.02, 0.05, bright)`;
const bib = (low, waist, chest, top) => `step(0.0, vBody.z) * step(vBody.y, ${top}) * step(${low}, vBody.y) * max(step(abs(vBody.x), vBody.y < ${waist} ? 0.2 : 0.046) * step(vBody.y, ${chest}), step(abs(abs(vBody.x) - 0.04), 0.006))`;

// ---- Mom's hair
/** Her bob swept back: everything below her ears drawn up and in to her head. */
function sweptBack(shape) {
  const g = shape.clone(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), back = 1 - smoothstep(z, 0.0, 0.07);
    const low = 0.8 - y; // how far below the top of her ears
    if (low <= 0) continue;
    const k = smoothstep(low, 0, 0.13), narrow = 1 - k * (0.14 + 0.34 * back);
    p.setXYZ(i, x * narrow, 0.8 - low * (1 - k * (0.32 + 0.2 * back)), (z + 0.01) * (1 - k * 0.42 * back) - 0.01);
  }
  return g;
}
/** Her bob grown long, down her back and past her shoulders. */
function grown(shape) {
  const g = shape.clone(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), back = 1 - smoothstep(z, 0.0, 0.06), low = 0.78 - y;
    if (low <= 0) continue;
    const k = smoothstep(low, 0, 0.1);
    p.setXYZ(i, x * (1 - k * 0.1), 0.78 - low * (1 + 1.5 * k * back), z - k * back * 0.012);
  }
  return g;
}
/** What goes on her head with her hair swept back: the nape of her neck, and a ponytail or a bun. */
function tiedUp(style, colour, tie) {
  const all = new THREE.Group(), tied = new THREE.Group();
  const nape = mesh(new THREE.SphereGeometry(1, 20, 14), plain(colour)); // no gap above her neck
  nape.scale.set(0.088, 0.085, 0.074);
  nape.position.set(0, 0.768, -0.03);
  if (style === 'bun') {
    const ball = mesh(new THREE.SphereGeometry(0.058, 20, 14), plain(colour)), coil = [];
    ball.scale.y = 0.86;
    for (let k = 0; k <= 40; k++) { const a = (k / 40) * 14, up = -0.3 + (k / 40) * 1.75, r = 0.05 * Math.cos(up); coil.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(up) * 0.045, Math.sin(a) * r)); }
    const strand = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 60, 0.014, 7), plain(colour));
    const band = mesh(new THREE.TorusGeometry(0.045, 0.011, 10, 24), tie);
    band.rotation.x = Math.PI / 2; band.position.y = -0.035;
    tied.add(ball, strand, band);
    tied.position.set(0, 0.978, -0.045);
    tied.rotation.x = -0.35;
  } else {
    const hair = tintMat(0.057, { side: THREE.DoubleSide }), band = mesh(new THREE.TorusGeometry(0.021, 0.011, 10, 20), tie), tail = mesh(loose('tails'), hair);
    tint(hair, colour);
    tail.scale.set(0.62, 0.78, 0.62);
    tail.rotation.set(0, 1.45, 0); // away from the back of her head
    band.rotation.x = 0.75;
    tied.add(band, tail);
    tied.position.set(0, 0.89, -0.115);
  }
  all.add(tied, nape);
  return all;
}

export function likeMom({ name, hair, style, tie, dress, flowers = dress, apron, eyes }) {
  const cloth = '(1.0 - step(0.7, vBody.y)) * smoothstep(0.62, 0.78, strong)'; // the yellow of the dress and shoes is a much stronger colour than skin
  return momModel({
    name,
    colours: {
      hair: [{ colour: hair, light: 0.055, where: 'smoothstep(0.25, 0.4, strong) * (1.0 - smoothstep(0.25, 0.4, bright))' }],
      mom: [
        // a few strands beside her eyes, but not the eyes and lashes
        { colour: hair, light: 0.055, where: 'step(0.73, vBody.y) * smoothstep(0.022, 0.035, bright) * (1.0 - smoothstep(0.18, 0.26, bright)) * smoothstep(0.35, 0.45, strong) * smoothstep(0.03, 0.036, distance(vec2(abs(vBody.x), vBody.y), vec2(0.0485, 0.755)))' },
        { colour: dress, light: 0.6, where: cloth },
        { colour: flowers, light: 0.33, where: `${cloth} * (1.0 - smoothstep(0.3, 0.4, own.g / max(own.r, 0.001)))` }, // they are orange
        ...(apron ? [{ colour: apron, where: bib('0.3', '0.5', '0.58', '0.66') }] : []),
        ...(eyes ? [{ colour: eyes, light: 0.12, where: iris('0.0485', '0.755', '0.027', '0.032') }] : []),
      ],
    },
    shapes: { hair: style === 'long' ? grown : sweptBack },
    head: style === 'long' ? null : tiedUp(style, hair, tie),
  });
}

export function likeDad({ name, hair, shirt, trousers, shoes, braces, apron, eyes, hat }) {
  const top = 'step(0.4, vBody.y) * step(vBody.y, 0.69) * (1.0 - smoothstep(0.03, 0.06, bright))';
  const changes = [
    hair && { colour: hair, light: 0.028, where: 'step(0.69, vBody.y) * (1.0 - smoothstep(0.05, 0.1, bright)) * smoothstep(0.95, 1.0, length(vec2((abs(vBody.x) - 0.043) / 0.036, (vBody.y - 0.764) / 0.033)) + step(vBody.z, 0.03))' },
    shirt && { colour: shirt, light: 0.0105, where: top },
    trousers && { colour: trousers, light: 0.1, where: 'step(vBody.y, 0.45) * step(0.045, bright) * smoothstep(0.5, 1.0, -strong)' },
    shoes && { colour: shoes, light: 0.0085, where: 'step(vBody.y, 0.09) * (1.0 - smoothstep(0.02, 0.04, bright))' },
    braces && { colour: braces, where: `${top} * step(abs(abs(vBody.x) - 0.045), 0.008)` },
    apron && { colour: apron, where: `${bib('0.4', '0.5', '0.59', '0.66')} * step(bright, 0.3)` },
    eyes && { colour: eyes, light: 0.12, where: iris('0.043', '0.764', '0.02', '0.026') },
  ].filter(Boolean);
  if (hat) hat.position.y += 0.93;
  return dadModel({ name, colours: { dad: changes }, head: hat });
}
