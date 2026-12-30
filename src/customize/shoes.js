// The shoes made in code: party shoes, rain boots, elf shoes, school shoes, knee boots, ballet shoes, and her bare feet.
// (The sneakers are part of her 3D model.) Each one is a stack of foot-shaped rings, so it is rounded like the sneakers.
// Everything is in body units, for her left foot; the right one is its mirror image.
import * as THREE from 'three';
import { mesh } from '../core/helpers.js';
import { pieces, wear } from '../girl/model.js';

const CX = 0.09; // the middle of her foot
// Rings from low to high: [height, heel, toe, half width]
const FOOT = [[0.004, -0.024, 0.14, 0.034], [0.014, -0.032, 0.152, 0.042], [0.03, -0.034, 0.15, 0.043], [0.046, -0.032, 0.13, 0.041], [0.064, -0.029, 0.1, 0.038], [0.09, -0.026, 0.072, 0.036], [0.125, -0.024, 0.052, 0.0345], [0.178, -0.022, 0.047, 0.0335]];
const LOW = [[0.012, -0.044, 0.168, 0.05], [0.026, -0.05, 0.178, 0.0565], [0.044, -0.049, 0.172, 0.056], [0.058, -0.046, 0.15, 0.052], [0.067, -0.043, 0.122, 0.0475], [0.07, -0.04, 0.104, 0.044]];
const BOOT = [[0.012, -0.05, 0.172, 0.054], [0.028, -0.056, 0.184, 0.061], [0.05, -0.056, 0.18, 0.062], [0.075, -0.053, 0.156, 0.06], [0.1, -0.05, 0.112, 0.057], [0.125, -0.049, 0.085, 0.056], [0.16, -0.05, 0.079, 0.058], [0.2, -0.054, 0.083, 0.063], [0.225, -0.057, 0.087, 0.067]];
const SLIPPER = [[0.004, -0.034, 0.15, 0.04], [0.012, -0.042, 0.163, 0.049], [0.026, -0.044, 0.165, 0.0505], [0.04, -0.041, 0.155, 0.048], [0.05, -0.038, 0.138, 0.0455], [0.056, -0.036, 0.122, 0.043]];
const KNEE = [[0.02, -0.046, 0.168, 0.05], [0.034, -0.052, 0.178, 0.0565], [0.052, -0.052, 0.172, 0.057], [0.074, -0.049, 0.144, 0.054], [0.1, -0.046, 0.1, 0.051], [0.13, -0.045, 0.076, 0.05], [0.18, -0.05, 0.076, 0.055], [0.23, -0.053, 0.084, 0.0585], [0.27, -0.05, 0.092, 0.0585]];

/** A point on such a stack: k 0..1 from the lowest ring to the highest, a: angle, 0 = toe. grow: that much bigger. */
function at(rings, k, a, grow = 0) {
  const f = k * (rings.length - 1), i = Math.min(rings.length - 2, Math.floor(f)), t = f - i;
  const p = [rings[Math.max(0, i - 1)], rings[i], rings[i + 1], rings[Math.min(rings.length - 1, i + 2)]];
  const [y, z0, z1, w] = [0, 1, 2, 3].map((c) => 0.5 * (2 * p[1][c] + (p[2][c] - p[0][c]) * t + (2 * p[0][c] - 5 * p[1][c] + 4 * p[2][c] - p[3][c]) * t * t + (3 * p[1][c] - p[0][c] - 3 * p[2][c] + p[3][c]) * t * t * t));
  const c = Math.cos(a), s = Math.sin(a), long = z1 - z0 > 0.16 ? 1 : 0;
  const x = Math.sign(s) * Math.abs(s) ** (1 - 0.14 * long) * (w + grow) * (1 - 0.07 * long * (1 - c)); // a narrower heel
  return new THREE.Vector3(CX + x, y, (z0 + z1) / 2 + ((z1 - z0) / 2 + grow) * c);
}
/** The k where the stack is this high. */
function heightK(rings, y) {
  let lo = 0, hi = 1;
  for (let n = 0; n < 20; n++) { const k = (lo + hi) / 2; if (at(rings, k, 0).y < y) lo = k; else hi = k; }
  return lo;
}
/** A surface through rows of points; round: the rows are closed rings. */
function surface(rows, cap = false) {
  const n = rows[0].length, p = [], uv = [], ix = [];
  rows.forEach((r, j) => r.forEach((v, i) => { p.push(v.x, v.y, v.z); uv.push(i / (n - 1), j / (rows.length - 1)); }));
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + n; ix.push(a, a + 1, b + 1, a, b + 1, b); }
  if (cap) { // close the underside
    const m = rows[0].reduce((s, v) => s.add(v), new THREE.Vector3()).divideScalar(n), c = p.length / 3;
    p.push(m.x, m.y, m.z); uv.push(0, 0);
    for (let i = 0; i < n - 1; i++) ix.push(c, i + 1, i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  const N = g.attributes.normal; // no seam where a ring closes
  if (rows[0][0].distanceTo(rows[0][n - 1]) < 1e-6) rows.forEach((r, j) => { const a = j * n, b = a + n - 1, v = new THREE.Vector3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); });
  return g;
}
const SEG = 36;
const ring = (fn) => Array.from({ length: SEG + 1 }, (_, i) => fn(i === SEG ? 0 : (i / SEG) * Math.PI * 2));
/** The whole stack as a shape. lift: how much higher the top edge is at her heel than at the front. */
function shell(rings, { from = 0, to = 1, grow = 0, lift = 0, rows = 18, cap = true } = {}) {
  return surface(Array.from({ length: rows + 1 }, (_, j) => {
    const k = from + ((to - from) * j) / rows;
    return ring((a) => { const v = at(rings, k, a, grow); v.y += lift * k * k * (1 - Math.cos(a)) / 2; return v; });
  }), cap);
}
/** A round cord along points. */
function cord(points, r, closed = false) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed), closed ? 48 : 24, r, 8, closed);
}
/** A flat sole with rounded sides, following the lowest ring. */
function sole(rings, y0, y1, grow) {
  const row = (y, g) => ring((a) => at(rings, 1 / (rings.length - 1), a, g).setY(y)), h = y1 - y0;
  return surface([row(y0, grow - 0.006), row(y0 + h * 0.25, grow), row(y0 + h * 0.75, grow), row(y1, grow - 0.004), row(y1, -0.012)], true);
}
const edge = (rings, k, grow, lift = 0) => ring((a) => { const v = at(rings, k, a, grow); v.y += lift * k * k * (1 - Math.cos(a)) / 2; return v; }).slice(0, -1).filter((_, i) => i % 2 === 0);

// softly lit like the rest of her, with a little shine
const cache = {};
function shoeMat(colour, rough = 0.45, metal = 0) {
  return cache[`${colour}${rough}${metal}`] ||= new THREE.MeshStandardMaterial({ color: colour, roughness: rough, metalness: metal, emissive: colour, emissiveIntensity: 0.22, side: THREE.DoubleSide });
}
const shade = (colour, k) => { const c = new THREE.Color(colour), h = {}; c.getHSL(h); return `#${c.setHSL(h.h, h.s, THREE.MathUtils.clamp(h.l + k, 0, 1)).getHexString()}`; };
const WHITE = shoeMat('#ffffff', 0.8);

// geometry, made once and mirrored for her right foot
const LIFT = 0.016;
const ankleBand = (y, dip, grow) => Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * 3.5; return at(FOOT, heightK(FOOT, y - dip * (1 - Math.cos(a)) / 1.2), a, grow); });
// a ballet ribbon: a flat band around her ankle. path(t), t 0..1, gives [height, angle]
const ribbon = (path, w = 0.0065) => surface([-1, -0.5, 0.5, 1].map((e) => Array.from({ length: 33 }, (_, i) => { const [y, a] = path(i / 32); return at(FOOT, heightK(FOOT, y + e * w), a, 0.0045 + 0.0015 * (1 - e * e)); })));
const heart = (() => { const s = new THREE.Shape(), r = 0.017; s.moveTo(0, -r); s.bezierCurveTo(-r * 1.9, r * 0.2, -r * 0.9, r * 1.5, 0, r * 0.55); s.bezierCurveTo(r * 0.9, r * 1.5, r * 1.9, r * 0.2, 0, -r); return new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2, curveSegments: 10 }); })();
const G = {
  foot: shell(FOOT, { rows: 24 }),
  toes: [[-0.03, 0.143, 0.0145], [-0.012, 0.15, 0.0115], [0.004, 0.148, 0.0105], [0.0185, 0.141, 0.01], [0.031, 0.13, 0.009]].map(([x, z, r]) => new THREE.SphereGeometry(r, 12, 10).scale(1, 0.95, 1.15).translate(CX + x, r + 0.004, z)),
  sock: shell([...FOOT.slice(0, 7), [0.17, -0.029, 0.054, 0.0405], [0.2, -0.033, 0.058, 0.045]], { rows: 26, grow: 0.0025 }),
  sockTop: cord(edge([[0.17, -0.029, 0.054, 0.0405], [0.2, -0.033, 0.058, 0.045]], 1, 0.003), 0.0065, true),
  low: shell(LOW, { lift: LIFT }),
  lowEdge: cord(edge(LOW, 1, 0.001, LIFT), 0.0035, true),
  lowSole: sole(LOW, 0.002, 0.018, 0.003),
  strap: cord(ankleBand(0.098, 0.026, 0.004), 0.0068),
  button: new THREE.SphereGeometry(0.0095, 12, 10),
  bowLoop: new THREE.SphereGeometry(0.0165, 14, 10).scale(1, 0.72, 0.6),
  bowKnot: new THREE.SphereGeometry(0.0088, 12, 10),
  boot: shell(BOOT, { rows: 26 }),
  bootSole: sole(BOOT, 0.002, 0.024, 0.004),
  bootBand: shell(BOOT, { from: 0.87, to: 1, grow: 0.003, rows: 4, cap: false }),
  bootRim: cord(edge(BOOT, 1, 0.001), 0.006, true),
  heart,
  knee: shell(KNEE, { rows: 28 }),
  kneeSole: sole(KNEE, 0.012, 0.028, 0.003),
  kneeHeel: surface([[0.001, -0.004], [0.004, 0], [0.026, 0.002]].map(([y, g]) => ring((a) => new THREE.Vector3(CX + Math.sin(a) * (0.04 + g), y, -0.012 + Math.cos(a) * (0.036 + g)))), true),
  kneeToe: surface([[0.001, -0.004], [0.004, 0], [0.016, 0.002]].map(([y, g]) => ring((a) => new THREE.Vector3(CX + Math.sin(a) * (0.05 + g), y, 0.12 + Math.cos(a) * (0.052 + g)))), true),
  kneeRim: cord(edge(KNEE, 1, 0.0005), 0.0055, true),
  kneeStraps: [0.105, 0.215].map((y) => cord(edge(KNEE, heightK(KNEE, y), 0.0015), 0.006, true)),
  buckle: new THREE.TorusGeometry(0.0095, 0.0028, 8, 16),
  slipper: shell(SLIPPER, { lift: 0.022 }),
  slipperEdge: cord(edge(SLIPPER, 1, 0.001, 0.022), 0.0028, true),
  ribbons: [ // they cross over her foot and again behind her ankle, and end in a band with a bow
    ...[-1, 1].map((s) => ribbon((t) => [0.062 + t * 0.098, s * (1.75 - t * 4.9)])),
    ribbon((t) => [0.163, t * Math.PI * 2]),
  ],
  elf: shell(LOW.slice(0, 5).concat([[0.078, -0.041, 0.092, 0.045]]), { lift: 0.008 }),
  elfToe: (() => { // the toe runs on into a curl
    const path = new THREE.CatmullRomCurve3([[0.12, 0.034], [0.165, 0.032], [0.2, 0.04], [0.222, 0.066], [0.214, 0.094], [0.196, 0.098]].map(([z, y]) => new THREE.Vector3(CX, y, z)));
    const rows = 22, side = new THREE.Vector3(1, 0, 0);
    return surface(Array.from({ length: rows + 1 }, (_, j) => { const t = j / rows, c = path.getPoint(t), up = path.getTangent(t).cross(side), r = THREE.MathUtils.lerp(0.047, 0.008, Math.min(1, t * 1.15) ** 0.62); return ring((a) => c.clone().addScaledVector(side, Math.sin(a) * r * (1 + 0.1 * (1 - t))).addScaledVector(up, -Math.cos(a) * Math.min(r, 0.03))); }));
  })(),
  bell: new THREE.SphereGeometry(0.0145, 14, 12).translate(CX, 0.098, 0.186),
  collar: (() => { // a felt collar with points
    const N = 7, rows = [0, 0.35, 0.7, 1].map((k) => Array.from({ length: N * 8 + 1 }, (_, i) => { const a = (i % (N * 8)) / (N * 8) * Math.PI * 2, tri = Math.abs(((i / 8) % 1) * 2 - 1), drop = k * (0.02 + 0.03 * tri); const v = at(FOOT, heightK(FOOT, 0.118), a, 0.006 + k * (0.012 + 0.012 * tri)); v.y -= drop; return v; }));
    return surface(rows.reverse());
  })(),
  collarTop: cord(edge(FOOT, heightK(FOOT, 0.119), 0.005), 0.0065, true),
};

const mirrored = (g) => { const m = g.clone().scale(-1, 1, 1); if (m.index) { const i = m.index.array; for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]]; } else for (const a of Object.values(m.attributes)) for (let k = 0; k < a.count; k += 3) for (let c = 0; c < a.itemSize; c++) { const o = k * a.itemSize + c, q = o + a.itemSize, t = a.array[o]; a.array[o] = a.array[q]; a.array[q] = t; } return m; };

/** Both feet. show(style, colour) puts on the shoes of that style; anything unknown (the sneakers) takes these off. */
const feet = [-1, 1].map((s) => {
  const side = s < 0 ? 'Right' : 'Left', all = new THREE.Group(), styles = {}, coloured = [];
  // paint: a material, or colour => material for the parts in the shoe's own colour
  const part = (style, g, paint, move = null) => {
    if (move) g = g.clone().applyMatrix4(move);
    const m = mesh(s < 0 ? mirrored(g) : g, typeof paint === 'function' ? WHITE : paint);
    (styles[style] ||= new THREE.Group()).add(m);
    if (typeof paint === 'function') coloured.push([style, m, paint]);
    return m;
  };
  const to = (v, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(v);

  // bare feet, in the skin colour of her picture
  const skinUv = pieces.feet.geometry.attributes.uv;
  [G.foot, ...G.toes].forEach((g) => { const c = g.clone(), n = c.attributes.position.count; c.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [skinUv.getX(0), skinUv.getY(0)]).flat(), 2)); part(g === G.foot ? 'skin' : 'toes', c, pieces.feet.material); });

  // party shoes: a strap over her foot and a bow with a sparkly stone
  const shiny = (c) => shoeMat(c, 0.25, 0.15), deep = (c) => shoeMat(shade(c, -0.1), 0.4);
  part('flat', G.low, shiny); part('flat', G.lowEdge, deep); part('flat', G.lowSole, deep); part('flat', G.strap, shiny);
  const bow = at(LOW, 0.8, 0, 0.004);
  [-1, 1].forEach((x) => part('flat', G.bowLoop, shiny, to(bow.clone().add(new THREE.Vector3(x * 0.0165, 0.005, 0)), -0.7, 0, x * 0.35)));
  part('flat', G.bowKnot, shoeMat('#fff4fa', 0.1, 0.2), to(bow.clone().add(new THREE.Vector3(0, 0.006, 0.003))));

  // rain boots: white soles, a white band at the top and a heart
  const rubber = (c) => shoeMat(c, 0.35);
  part('boot', G.boot, rubber); part('boot', G.bootSole, WHITE); part('boot', G.bootBand, WHITE); part('boot', G.bootRim, WHITE);
  part('boot', G.heart, WHITE, to(at(BOOT, heightK(BOOT, 0.155), 0.95, 0.0005), 0, 0.95));

  // elf shoes: a curly toe with a bell, and a collar with points
  const felt = (c) => shoeMat(c, 0.9);
  part('elf', G.elf, felt); part('elf', G.elfToe, felt); part('elf', G.lowSole, deep); part('elf', G.collar, WHITE); part('elf', G.collarTop, WHITE);
  part('elf', G.bell, shoeMat('#ffd23f', 0.3, 0.4));

  // school shoes: shiny bar shoes with a silver button, and white ankle socks
  const patent = (c) => shoeMat(shade(c, 0.02), 0.2, 0.1), grey = (c) => shoeMat(shade(c, 0.16), 0.5);
  part('school', G.sock, WHITE); part('school', G.sockTop, WHITE);
  part('school', G.low, patent); part('school', G.lowEdge, grey); part('school', G.lowSole, grey); part('school', G.strap, patent);
  part('school', G.button, shoeMat('#dfe3ec', 0.25, 0.5), to(at(FOOT, heightK(FOOT, 0.083), 1.15, 0.009)));

  // Rumi boots: up to just below her knee, with straps, silver buckles and a chunky sole
  const silver = shoeMat('#dfe3ec', 0.25, 0.5);
  part('kneeboot', G.knee, patent); part('kneeboot', G.kneeSole, grey); part('kneeboot', G.kneeHeel, grey); part('kneeboot', G.kneeToe, grey); part('kneeboot', G.kneeRim, grey);
  G.kneeStraps.forEach((g, i) => { part('kneeboot', g, grey); part('kneeboot', G.buckle, silver, to(at(KNEE, heightK(KNEE, [0.105, 0.215][i]), 0.75, 0.008), 0, 0.75)); });

  // ballet shoes: satin slippers with ribbons crossed around her ankles and a little bow in front
  const satin = (c) => shoeMat(c, 0.3, 0.05);
  part('ballet', G.slipper, satin); part('ballet', G.slipperEdge, deep);
  G.ribbons.forEach((g) => part('ballet', g, satin));
  const knot = at(FOOT, heightK(FOOT, 0.163), 0, 0.007);
  [-1, 1].forEach((x) => part('ballet', G.bowLoop, satin, to(knot.clone().add(new THREE.Vector3(x * 0.0165, 0.001, 0)), 0, 0, x * 0.3)));
  part('ballet', G.bowKnot, deep, to(knot));

  Object.values(styles).forEach((g) => all.add(g));
  // the shaft of a boot goes with her lower leg, the toes bend, the rest goes with her foot
  const { smoothstep } = THREE.MathUtils;
  const sync = wear(all, (x, y, z) => { const leg = smoothstep(y, 0.1, 0.17), toe = smoothstep(z, 0.085, 0.13) * (1 - leg); return { [`${side}Leg`]: leg, [`${side}ToeBase`]: toe, [`${side}Foot`]: 1 - leg - toe }; });
  return { styles, coloured, sync };
});
pieces.feet.visible = false;

/** Shoes of one style (or 'barefoot'), to put on another child: [{ geometry, material }]. */
export function shoeParts(style, colour) {
  return feet.flatMap(({ styles, coloured, sync }) => {
    const paints = new Map(coloured.map(([, m, paint]) => [m, paint(colour)]));
    const worn = style === 'barefoot' ? [styles.skin, styles.toes] : [styles[style]];
    return sync.pairs.filter(([o]) => worn.includes(o.parent)).map(([o, m]) => ({ geometry: m.geometry, material: paints.get(o) || o.material }));
  });
}

/** tights: the material of the stockings she has on, if any. They cover her feet too. */
export function showShoes(style, colour, tights = null) {
  feet.forEach(({ styles, coloured, sync }) => {
    Object.entries(styles).forEach(([k, g]) => { g.visible = k === style; });
    styles.skin.visible = style === 'barefoot' || style === 'flat' || style === 'elf' || style === 'ballet';
    styles.skin.children.forEach((m) => { m.material = tights || pieces.feet.material; });
    styles.toes.visible = style === 'barefoot' && !tights;
    coloured.forEach(([k, m, paint]) => { if (k === style) m.material = paint(colour); });
    sync();
  });
}
