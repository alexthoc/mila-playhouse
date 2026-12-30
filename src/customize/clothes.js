// The clothes she wears: tops, trousers, shoes, dress skirts, the tiara, and their materials.
// T-shirt, shorts, trousers and sneakers are pieces of her 3D model (girl/model.js) with a fabric laid on them.
// Skirts are made here and put on her skeleton with wear(). The other shoes are in shoes.js.
// applyOutfit() shows the pieces that match the current look.
import * as THREE from 'three';
import { mat, mesh, rbox, canvasTex, heartPath, starPath } from '../core/helpers.js';
import { head, SKIN } from '../girl/girl.js';
import { pieces, rest, tintMat, tint, fabric, wear } from '../girl/model.js';
import { OUTFITS } from './catalog/clothes.js';
import { look } from './look.js';
import { tuckBun } from './hair.js';
import { showShoes } from './shoes.js';
import { floppyCone } from './floppy-cone.js';

// Skirts are drawn round, but her waist is slim and a little flat: narrower at the top, full width at the hem.
function toWaist(grp) {
  grp.position.y = 0.025; // just under the hem of the top
  grp.updateMatrixWorld(true);
  const v = new THREE.Vector3(), back = new THREE.Matrix4();
  grp.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry = o.geometry.clone();
    back.copy(o.matrixWorld).invert();
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      const k = THREE.MathUtils.smoothstep(v.y, 0.3, 0.56);
      v.x *= 1 - 0.2 * k; v.z = v.z * (1 - 0.34 * k) + 0.032 * k; // her waist is a little in front of the middle
      v.applyMatrix4(back);
      p.setXYZ(i, v.x, v.y, v.z);
    }
  });
}
// the hem follows her legs, the waist her hips and the top her chest
function skirtWeights(x, y) {
  const { smoothstep } = THREE.MathUtils;
  const legs = (1 - smoothstep(y, 0.3, 0.56)) * 0.62, left = smoothstep(x, -0.13, 0.13);
  const chest = smoothstep(y, 0.62, 0.8), hips = 1 - smoothstep(y, 0.52, 0.64), up = 1 - legs;
  return { RightUpLeg: legs * (1 - left), LeftUpLeg: legs * left, Spine2: chest * up, Hips: hips * up, Spine1: (1 - chest - hips) * up };
}
// Sitting down, a skirt lies over her lap: flat around her thighs, and over her knees if they are bent. The bones
// already turn each point part of the way (`legs` in skirtWeights), so this gives the point that ends up right after that.
function skirtSeated(x, y, z, piece, bent) {
  const { smoothstep, clamp, lerp } = THREE.MathUtils;
  const hip = rest.LeftUpLeg.pos, thigh = hip.y - rest.LeftLeg.pos.y;
  const legs = (1 - smoothstep(y, 0.3, 0.56)) * 0.62;
  let ty, tz, tx = x;
  if (piece.userData.cape) { // spread out behind her on the seat
    ty = Math.max(y, hip.y - 0.03); tz = Math.max(z, -0.22);
  } else {
    // the back tucks in under her, so it doesn't stick out behind her or show between her legs
    const back = z < hip.z, fall = hip.y - y;
    const down = back ? fall * lerp(0.5, 1, smoothstep(fall, 0.25, 0.42)) : fall, over = clamp((z - hip.z) * 0.5, -0.075, 0.092);
    const k = smoothstep(down, -0.08, 0.08), past = bent ? Math.max(0, down - thigh) : 0;
    const turn = Math.min(past / 0.1, 1) * Math.PI / 2;
    if (back) z = hip.z + (z - hip.z) * 0.6;
    ty = lerp(y, hip.y + over * Math.cos(turn) - Math.max(0, past - 0.05), k);
    tz = lerp(z, hip.z + Math.min(down, down - past + Math.min(past, 0.04)) + over * Math.sin(turn), k);
    const wide = Math.abs(x);
    tx = lerp(x, Math.sign(x) * Math.min(wide, 0.13 + (wide - 0.13) * 0.4), k);
  }
  const dy = ty - hip.y, dz = tz - hip.z, stay = 1 - legs, det = stay * stay + legs * legs;
  return [tx, hip.y + (stay * dy - legs * dz) / det, hip.z + (legs * dy + stay * dz) / det];
}

// Skirts are turned from a profile ([radius, height] from the waist down), with folds that get deeper towards the hem.
// folds: [how many, how deep, 1 for sharp pleats]
const SEG = 144;
function hang([r, y], a, folds) {
  if (folds) {
    const [n, deep, sharp] = folds, k = THREE.MathUtils.smoothstep(0.58 - y, 0, 0.26);
    const wave = sharp ? 1 - 2 * Math.abs((((a * n) / Math.PI / 2) % 1) * 2 - 1) : Math.cos(a * n) + 0.3 * Math.cos(a * (n * 2 - 3) + 1);
    r += deep * k * wave;
    y += sharp ? 0 : deep * 0.25 * k * wave;
  }
  return new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
}
function cloth(points, material, folds) {
  const line = new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r, y))), rows = 22, p = [], uv = [], ix = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= SEG; i++) {
    const q = line.getPoint(j / rows), v = hang([q.x, q.y], ((i % SEG) / SEG) * Math.PI * 2 + Math.PI, folds);
    p.push(v.x, v.y, v.z); uv.push(i / SEG, j / rows);
    if (j < rows && i < SEG) { const a = j * (SEG + 1) + i, b = a + SEG + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return mesh(g, material);
}
/** A cord along the hem, folds and all. */
function trim(points, folds, thick, material) {
  const end = points[points.length - 1], line = Array.from({ length: 96 }, (_, i) => hang(end, (i / 96) * Math.PI * 2, folds));
  return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line, true), 144, thick, 8, true), material);
}
const skirts = {};
const skirtProfiles = {
  gown: [[0.16, 0.6], [0.2, 0.5], [0.28, 0.35], [0.37, 0.18], [0.42, 0.06]],
  dots: [[0.16, 0.6], [0.196, 0.5], [0.226, 0.4], [0.25, 0.3]],
  elf: [[0.16, 0.6], [0.196, 0.5], [0.226, 0.4], [0.25, 0.31]],
  gingham: [[0.16, 0.6], [0.194, 0.5], [0.22, 0.4], [0.24, 0.28]],
  nightie: [[0.16, 0.6], [0.192, 0.5], [0.214, 0.36], [0.235, 0.2]],
  tieredTop: [[0.16, 0.6], [0.2, 0.52], [0.232, 0.43]],
  tieredBottom: [[0.19, 0.5], [0.222, 0.41], [0.258, 0.29]],
  rainbow: [[0.16, 0.6], [0.196, 0.5], [0.228, 0.4], [0.256, 0.28]],
  popstar: [[0.16, 0.6], [0.2, 0.52], [0.24, 0.42], [0.272, 0.33]],
  ice: [[0.16, 0.6], [0.185, 0.5], [0.23, 0.36], [0.3, 0.2], [0.37, 0.05]],
  iceCape: [[0.13, 0.87], [0.2, 0.76], [0.27, 0.56], [0.36, 0.3], [0.45, 0.06], [0.44, 0.03]],
  balletTop: [[0.15, 0.605], [0.215, 0.585], [0.285, 0.545], [0.325, 0.505]],
  balletMiddle: [[0.15, 0.59], [0.22, 0.56], [0.285, 0.515], [0.32, 0.47]],
  balletBottom: [[0.15, 0.575], [0.215, 0.535], [0.27, 0.485], [0.3, 0.435]],
  tutuTop: [[0.16, 0.6], [0.215, 0.53], [0.255, 0.45]],
  tutuBottom: [[0.18, 0.54], [0.235, 0.46], [0.275, 0.38]],
};
const FOLDS = {
  gown: [11, 0.014], dots: [9, 0.017], elf: [9, 0.013], gingham: [16, 0.012, 1], nightie: [10, 0.012], tieredTop: [12, 0.014], tieredBottom: [13, 0.018],
  rainbow: [9, 0.018], popstar: [11, 0.02], ice: [11, 0.008], balletTop: [19, 0.034], balletMiddle: [21, 0.036], balletBottom: [17, 0.034], tutuTop: [15, 0.018], tutuBottom: [17, 0.02],
};
// how often a print goes round, so dots are round and checks are square
const PRINT = { gown: [3, 1], dots: [3, 1], gingham: [2, 0.5], nightie: [3, 1], popstar: [3, 1], ice: [3, 1] };
const skirtOf = (style, material) => cloth(skirtProfiles[style], material, FOLDS[style]);
const RAINBOW = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc'];
// flip: skirts map the texture upside down compared with tops, so red still ends up on top
function rainbowBands(g, w, h, flip = false) {
  const bands = flip ? [...RAINBOW].reverse() : RAINBOW;
  bands.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, (h / bands.length) * i, w, h / bands.length + 1); });
}
function daisy(g, x, y, r, petal, centre) {
  g.fillStyle = petal;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.75, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = centre; g.beginPath(); g.arc(x, y, r * 0.7, 0, Math.PI * 2); g.fill();
}

// pajama print: little crescent moons and white stars, with a white collar and buttons on the top
function crescent(g, x, y, r, col, bg) {
  g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.fillStyle = bg; g.beginPath(); g.arc(x + r * 0.5, y - r * 0.35, r * 0.85, 0, Math.PI * 2); g.fill();
}
// ice princess print: six-armed snowflakes with little side branches
function snowflake(g, x, y, r, col) {
  g.strokeStyle = col; g.lineWidth = Math.max(1.5, r / 6); g.lineCap = 'round';
  g.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2, cx = Math.cos(a), cy = Math.sin(a);
    g.moveTo(x, y); g.lineTo(x + cx * r, y + cy * r);
    const bx = x + cx * r * 0.55, by = y + cy * r * 0.55;
    [-0.8, 0.8].forEach((t) => { g.moveTo(bx, by); g.lineTo(bx + Math.cos(a + t) * r * 0.35, by + Math.sin(a + t) * r * 0.35); });
  }
  g.stroke();
}
function moonPrint(g, w, h, item) {
  for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) {
    const px = x * 64 + (y % 2 ? 44 : 12), py = y * 52 + 26;
    crescent(g, px, py, 11, item.color2, item.color);
    g.fillStyle = '#ffffff'; starPath(g, (px + 32) % w, py + 18, 5);
  }
}

// clothing materials built from the catalogue
function fabricTexture(item, kind) {
  return canvasTex([256, 256], (g, w, h) => {
    g.fillStyle = item.color; g.fillRect(0, 0, w, h);
    if (kind === 'shirt') {
      if (item.pattern === 'heart') { g.fillStyle = item.color2; heartPath(g, w / 2, h * 0.32, 60); }
      if (item.pattern === 'star') { g.fillStyle = item.color2; starPath(g, w / 2, h * 0.45, 40); }
      if (item.pattern === 'stripes') { g.fillStyle = item.color2; for (let y = 0; y < h; y += 42) g.fillRect(0, y, w, 16); }
      if (item.pattern === 'rainbow') rainbowBands(g, w, h);
      if (item.pattern === 'flower') {
        daisy(g, w / 2, h * 0.42, 22, item.color2, '#ffd23f');
        [[30, 40], [220, 60], [60, 200], [200, 210], [128, 236]].forEach(([x, y]) => daisy(g, x, y, 9, item.color2, '#ffd23f'));
      }
      if (item.pattern === 'moons') {
        moonPrint(g, w, h, item);
        g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 16); // collar
        g.fillRect(w / 2 - 3, 16, 6, h); // button strip
        [60, 120, 180].forEach((y) => { g.fillStyle = '#ffd1e4'; g.beginPath(); g.arc(w / 2, y, 8, 0, Math.PI * 2); g.fill(); });
      }
      if (item.pattern === 'sparkle') {
        // pop star top: a big gold star, gold glitter all over and a shiny gold hem
        g.fillStyle = item.color2; starPath(g, w / 2, h * 0.42, 46);
        g.fillStyle = 'rgba(255,240,170,0.9)';
        for (let i = 0; i < 26; i++) starPath(g, (i * 83 + 17) % w, (i * 59 + 11) % h, 3 + (i % 3) * 2);
        g.fillStyle = item.color2; g.fillRect(0, h * 0.86, w, h * 0.14);
      }
      if (item.pattern === 'jacket') {
        // open yellow jacket over a short white crop top: white middle, collar lapels, a zip line and pockets
        g.fillStyle = item.color2; g.fillRect(w * 0.36, 0, w * 0.28, h);
        g.fillStyle = SKIN; g.fillRect(w * 0.36, h * 0.68, w * 0.28, h * 0.32); // short white top: her belly shows
        g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(w * 0.36, h * 0.68, w * 0.28, 4);
        g.fillStyle = item.color;
        g.beginPath(); g.moveTo(w * 0.36, 0); g.lineTo(w * 0.47, 0); g.lineTo(w * 0.36, h * 0.3); g.fill();
        g.beginPath(); g.moveTo(w * 0.64, 0); g.lineTo(w * 0.53, 0); g.lineTo(w * 0.64, h * 0.3); g.fill();
        g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(w * 0.355, 0, 3, h); g.fillRect(w * 0.64 - 3, 0, 3, h);
        g.fillRect(w * 0.1, h * 0.62, w * 0.18, 4); g.fillRect(w * 0.72, h * 0.62, w * 0.18, 4);
        g.fillStyle = '#e5a800'; g.fillRect(0, h * 0.9, w * 0.36, h * 0.1); g.fillRect(w * 0.64, h * 0.9, w * 0.36, h * 0.1);
      }
      if (item.pattern === 'elf') {
        // white zigzag collar, gold buttons and a black belt with a gold buckle
        g.fillStyle = item.color2; g.fillRect(0, 0, w, 18);
        g.beginPath(); g.moveTo(0, 18);
        for (let x = 0; x <= w; x += 32) { g.lineTo(x + 16, 48); g.lineTo(x + 32, 18); }
        g.closePath(); g.fill();
        g.fillStyle = '#ffd23f';
        [100, 140].forEach((y) => { g.beginPath(); g.arc(w / 2, y, 9, 0, Math.PI * 2); g.fill(); });
        g.fillStyle = '#2f2f3a'; g.fillRect(0, h * 0.76, w, h * 0.13);
        g.fillStyle = '#ffd23f'; g.fillRect(w / 2 - 20, h * 0.74, 40, h * 0.17);
        g.fillStyle = '#2f2f3a'; g.fillRect(w / 2 - 10, h * 0.785, 20, h * 0.08);
      }
    }
    if (kind === 'dress') {
      if (item.style === 'dots') {
        g.fillStyle = item.color2;
        for (let y = 0; y < 6; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc(x * 32 + (y % 2 ? 16 : 0) + 8, y * 44 + 16, 6, 0, Math.PI * 2); g.fill(); }
      }
      if (item.style === 'gown') {
        const grd = g.createLinearGradient(0, 0, 0, h);
        grd.addColorStop(0, item.color2); grd.addColorStop(1, item.color);
        g.fillStyle = grd; g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(255,255,255,0.9)';
        for (let i = 0; i < 40; i++) starPath(g, (i * 71) % w, (i * 43) % h, 3 + (i % 3));
      }
      if (item.style === 'ice') {
        // icy blue fading to pale frost, with snowflakes and glitter
        const grd = g.createLinearGradient(0, 0, 0, h);
        grd.addColorStop(0, item.color2); grd.addColorStop(0.55, '#b5e6ff'); grd.addColorStop(1, item.color);
        g.fillStyle = grd; g.fillRect(0, 0, w, h);
        [[40, 50, 18], [150, 30, 12], [220, 110, 16], [90, 140, 13], [30, 210, 15], [170, 200, 19], [120, 240, 10], [240, 230, 11]].forEach(([x, y, r]) => snowflake(g, x, y, r, 'rgba(255,255,255,0.9)'));
        g.fillStyle = 'rgba(255,255,255,0.85)';
        for (let i = 0; i < 50; i++) { g.beginPath(); g.arc((i * 73 + 9) % w, (i * 41 + 5) % h, 1.6 + (i % 3) * 0.6, 0, Math.PI * 2); g.fill(); }
      }
      if (item.style === 'rainbow') rainbowBands(g, w, h, true);
      if (item.style === 'nightie') moonPrint(g, w, h, item);
      if (item.style === 'gingham') {
        // classic school check: white with see-through dark blue bands both ways
        const n = 24, sz = w / n;
        g.fillStyle = item.color2; g.fillRect(0, 0, w, h);
        g.fillStyle = item.color; g.globalAlpha = 0.5;
        for (let k = 0; k < n; k += 2) { g.fillRect(k * sz, 0, sz, h); g.fillRect(0, k * sz, w, sz); }
        g.globalAlpha = 1;
      }
      if (item.style === 'popstar') {
        // stage dress: purple fading to pink, covered in gold sequins and little stars
        const grd = g.createLinearGradient(0, 0, 0, h);
        grd.addColorStop(0, item.color); grd.addColorStop(1, '#ff6fb5');
        g.fillStyle = grd; g.fillRect(0, 0, w, h);
        g.fillStyle = item.color2;
        for (let y = 0; y < 9; y++) for (let x = 0; x < 10; x++) { g.beginPath(); g.arc(x * 26 + (y % 2 ? 13 : 0) + 6, y * 30 + 10, 3.5, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = '#ffffff';
        for (let i = 0; i < 12; i++) starPath(g, (i * 89 + 30) % w, (i * 53 + 20) % h, 6);
      }
      if (item.style === 'tiered') {
        g.fillStyle = item.color2;
        for (let x = 0; x < w; x += 24) { g.beginPath(); g.arc(x + 12, h, 12, Math.PI, 0); g.fill(); }
      }
    }
    if (kind === 'pants' && item.pattern === 'candy') {
      g.fillStyle = item.color2;
      for (let y = 0; y < h; y += 48) g.fillRect(0, y, w, 22);
    }
    if (kind === 'pants' && item.pattern === 'stars') {
      g.fillStyle = item.color2;
      for (let i = 0; i < 18; i++) starPath(g, (i * 67) % w, (i * 97) % h, 7 + (i % 3) * 2);
    }
    if (kind === 'pants' && item.pattern === 'moons') moonPrint(g, w, h, item);
    if (kind === 'pants' && item.pattern === 'frayed') {
      // light-wash cut-offs: faded patches, a couple of rips, a black belt and a frayed white hem
      g.fillStyle = 'rgba(255,255,255,0.22)';
      [[50, 110, 40, 60], [180, 120, 36, 56]].forEach(([x, y, rw, rh]) => { g.beginPath(); g.ellipse(x, y, rw, rh, 0, 0, Math.PI * 2); g.fill(); });
      g.strokeStyle = item.color2; g.lineWidth = 4;
      [[40, 140], [190, 160], [70, 170]].forEach(([x, y]) => { g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x + 14, y); g.moveTo(x - 12, y + 7); g.lineTo(x + 12, y + 7); g.stroke(); });
      g.fillStyle = '#2b2226'; g.fillRect(0, 0, w, 22);
      g.fillStyle = '#d9dde6'; g.fillRect(w / 2 - 12, 2, 24, 18);
      g.fillStyle = item.color2;
      for (let x = 0; x < w; x += 8) g.fillRect(x, h - 14 - (x % 24 ? 0 : 6), 4, 20);
    }
    if (kind === 'pants' && item.pattern === 'hearts') {
      g.fillStyle = item.color2;
      for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) heartPath(g, x * 64 + (y % 2 ? 48 : 16), y * 52 + 8, 24);
    }
    if (kind === 'pants' && item.style !== 'slim' && item.style !== 'skirt' && item.pattern !== 'moons' && item.pattern !== 'frayed') {
      g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 3;
      g.setLineDash([8, 6]);
      g.beginPath(); g.moveTo(w * 0.25, 0); g.lineTo(w * 0.25, h); g.moveTo(w * 0.75, 0); g.lineTo(w * 0.75, h); g.stroke();
    }
  });
}
const shirtTex = OUTFITS.shirts.map((it) => fabricTexture(it, 'shirt'));
const pantsTex = OUTFITS.pants.map((it) => { const t = fabricTexture(it, 'pants'); t.wrapS = THREE.RepeatWrapping; t.channel = 1; return t; });
const pantsTrimMats = OUTFITS.pants.map((it) => mat(it.color2 || it.color, { roughness: 0.8, side: THREE.DoubleSide }));
// how light her picture is on each piece, so a fabric keeps its own brightness
const topMat = pieces.shirt.material = pieces.hem.material = pieces.tuck.material = tintMat(0.372, { side: THREE.DoubleSide });
const shortsMat = pieces.shorts.material = tintMat(0.103, { side: THREE.DoubleSide });
const trouserMat = pieces.jeans.material = pieces.leggings.material = new THREE.MeshLambertMaterial({ emissive: '#ffffff', emissiveIntensity: 0.3 });
// trousers stop just inside the top of a boot, so they don't show through it
const trouserEnd = { value: 0 }, BOOT_TOP = { boot: 0.195, kneeboot: 0.24 };
trouserMat.onBeforeCompile = (s) => {
  s.uniforms.uEnd = trouserEnd;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vStandY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvStandY = position.y;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vStandY; uniform float uEnd;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vStandY < uEnd) discard;');
};
const sneakerMat = pieces.shoes.material = tintMat(0.27, { only: true });
const underMat = pieces.under.material = new THREE.MeshLambertMaterial({ emissiveIntensity: 0.3 });
const pantsSkirtMats = OUTFITS.pants.map((it) => mat(it.color, { roughness: 0.8, side: THREE.DoubleSide }));
const dressMats = OUTFITS.dresses.map((it) => {
  const map = fabricTexture(it, 'dress');
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  if (PRINT[it.style]) map.repeat.set(...PRINT[it.style]);
  return new THREE.MeshStandardMaterial({ map, roughness: 0.7, side: THREE.DoubleSide });
});
// ice princess bodice: pale crystal blue with little white glints
const iceBodice = canvasTex([128, 128], (g, w, h) => {
    g.fillStyle = '#a8e2ff'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 30; i++) { const x = (i * 37 + 5) % w, y = (i * 23 + 9) % h, r = 2 + (i % 3); g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.6, y); g.lineTo(x, y + r); g.lineTo(x - r * 0.6, y); g.fill(); }
  });
// the top of a dress: a fabric, or one colour
const bodice = (it, i) => (it.style === 'gingham' ? dressMats[i].map : it.style === 'ice' ? iceBodice : it.style === 'gown' ? it.color2 : it.color);
const dressTrimMats = OUTFITS.dresses.map((it) => mat(it.color2, { roughness: 0.7, side: THREE.DoubleSide }));

OUTFITS.dresses.forEach((it, i) => {
  const grp = new THREE.Group();
  if (it.style === 'tiered') {
    grp.add(skirtOf('tieredTop', dressMats[i]));
    grp.add(skirtOf('tieredBottom', dressTrimMats[i]));
  } else if (it.style === 'ballet') {
    // three layers of tulle that stand out around her
    grp.add(skirtOf('balletBottom', dressMats[i]), skirtOf('balletMiddle', dressTrimMats[i]), skirtOf('balletTop', dressMats[i]));
  } else {
    grp.add(skirtOf(it.style, dressMats[i]));
  }
  if (it.style === 'elf') {
    // fluffy white hem and a gold buckle on the belt
    const hem = trim(skirtProfiles.elf, FOLDS.elf, 0.024, mat(it.color2, { roughness: 0.95 }));
    const buckle = rbox(0.08, 0.06, 0.03, 0.01, mat('#ffd23f', { metalness: 0.4, roughness: 0.35 }));
    buckle.position.set(0, 0.58, 0.18);
    grp.add(hem, buckle);
  }
  if (it.style === 'popstar') {
    // shiny gold hem and a gold star on the belt
    const gold = mat(it.color2, { metalness: 0.5, roughness: 0.3 });
    const hem = trim(skirtProfiles.popstar, FOLDS.popstar, 0.009, gold);
    const star = mesh(new THREE.ExtrudeGeometry(starShape(0.05), { depth: 0.015, bevelEnabled: false }), gold);
    star.position.set(0, 0.585, 0.175);
    grp.add(hem, star);
  }
  if (it.style === 'ice') {
    // a see-through frosty cape from her shoulders to the floor, behind her, and a sparkly frost hem
    const capeMat = new THREE.MeshStandardMaterial({
      map: canvasTex([256, 256], (g, w, h) => {
        g.fillStyle = 'rgba(200,236,255,0.55)'; g.fillRect(0, 0, w, h);
        for (let k = 0; k < 14; k++) snowflake(g, (k * 97 + 20) % w, (k * 61 + 24) % h, 9 + (k % 3) * 4, 'rgba(255,255,255,0.95)');
      }),
      transparent: true, opacity: 0.75, roughness: 0.25, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false,
    });
    const cape = new THREE.Mesh(new THREE.LatheGeometry(skirtProfiles.iceCape.map(([r, y]) => new THREE.Vector2(r, y)), 32, Math.PI * 0.62, Math.PI * 0.76), capeMat);
    cape.position.z = -0.03;
    cape.userData.cape = true;
    const frost = trim(skirtProfiles.ice, FOLDS.ice, 0.012, mat('#ffffff', { roughness: 0.2, metalness: 0.3 }));
    grp.add(cape, frost);
  }
  if (it.style === 'nightie') {
    // soft white frill around the hem
    const frill = trim(skirtProfiles.nightie, FOLDS.nightie, 0.012, mat('#ffffff', { roughness: 0.95 }));
    grp.add(frill);
  }
  // waist sash
  const sashMat = it.style === 'gown' || it.style === 'popstar' ? mat('#ffd23f', { metalness: 0.3, roughness: 0.4 }) : it.style === 'ice' ? mat('#dff4ff', { metalness: 0.4, roughness: 0.25 }) : it.style === 'elf' ? mat('#2f2f3a') : it.style === 'ballet' ? mat('#ff74a6', { roughness: 0.4 }) : mat('#ffffff');
  const sash = mesh(new THREE.TorusGeometry(0.166, 0.015, 10, 48), sashMat);
  sash.rotation.x = Math.PI / 2;
  sash.position.y = 0.58;
  grp.add(sash);
  toWaist(grp);
  grp.userData.sync = wear(grp, skirtWeights, skirtSeated);
  skirts[i] = grp;
});
// a flat five-point star shape (for 3D gold stars)
function starShape(r) {
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    if (i === 0) sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  return sh;
}
// skirts worn instead of trousers (pants with style 'skirt'): a fluffy two-layer tutu
const pantsSkirts = {};
OUTFITS.pants.forEach((it, i) => {
  if (it.style !== 'skirt') return;
  const grp = new THREE.Group();
  grp.add(skirtOf('tutuBottom', pantsTrimMats[i]));
  grp.add(skirtOf('tutuTop', pantsSkirtMats[i]));
  toWaist(grp);
  grp.userData.sync = wear(grp, skirtWeights, skirtSeated);
  pantsSkirts[i] = grp;
});

// tiara for the princess gown
const tiara = new THREE.Group();
const tiaraMat = mat('#ffd23f', { metalness: 0.5, roughness: 0.3 });
const tBand = mesh(new THREE.TorusGeometry(0.17, 0.014, 8, 32, Math.PI), tiaraMat);
tBand.rotation.x = -Math.PI / 2 + 0.35;
tiara.add(tBand);
[-0.1, 0, 0.1].forEach((x, i) => {
  const p = mesh(new THREE.ConeGeometry(0.025, i === 1 ? 0.09 : 0.06, 8), tiaraMat);
  p.position.set(x, 0.045, 0.15 - Math.abs(x) * 0.6);
  tiara.add(p);
});
const tGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.025), new THREE.MeshStandardMaterial({ color: '#ff74a6', emissive: '#ff2a7a', emissiveIntensity: 0.5 }));
tGem.position.set(0, 0.025, 0.17);
tiara.add(tGem);
tiara.position.set(0, 0.185, 0.03); tiara.rotation.x = -0.1;
tiara.visible = false;
head.add(tiara);

// elf hat, worn with the elf top or the elf dress: a floppy red cone with a white brim and pompom
const elfHat = new THREE.Group();
const hatRed = mat('#e0312f');
const hatWhite = mat('#ffffff', { roughness: 0.95 });
const hBrim = mesh(new THREE.TorusGeometry(0.215, 0.045, 10, 32), hatWhite);
hBrim.rotation.x = Math.PI / 2;
const hCone = mesh(floppyCone(0.235, -0.01, 0.17, 0.42, -0.02), hatRed);
const hPom = mesh(new THREE.SphereGeometry(0.055, 14, 10), hatWhite);
hPom.position.set(0.17, 0.42, -0.02);
elfHat.add(hBrim, hCone, hPom);
elfHat.position.set(0, 0.16, -0.02); elfHat.rotation.x = -0.18;
elfHat.visible = false;
head.add(elfHat);

/** A dress by its id, to put on another child: { top: fabric of the top, skirt: [{ geometry, material }] }. */
export function dressParts(id) {
  const i = OUTFITS.dresses.findIndex((it) => it.id === id);
  return { top: bodice(OUTFITS.dresses[i], i), skirt: skirts[i].userData.sync.pairs.map(([o, m]) => ({ geometry: m.geometry, material: o.material })) };
}

// stockings: her own legs and feet in another colour
const ownLegs = pieces.legs.material;
const tightsMats = OUTFITS.tights.map((it) => new THREE.MeshLambertMaterial({ color: it.color, emissive: it.color, emissiveIntensity: 0.3 }));
/** Put stockings on. If long trousers or a gown would hide them, she gets a tutu with them. */
export function putOnTights(i) {
  look.tights = i;
  const { dresses, pants } = OUTFITS;
  const hidden = look.dress >= 0 ? ['gown', 'ice'].includes(dresses[look.dress].style) : ['long', 'slim'].includes(pants[look.pants].style);
  if (hidden) { look.dress = -1; look.pants = pants.findIndex((it) => it.id === 'tutu'); }
}

export function applyOutfit() {
  const d = look.dress;
  const wearingDress = d >= 0;
  if (!wearingDress) fabric(topMat, shirtTex[look.shirt]);
  else {
    const b = bodice(OUTFITS.dresses[d], d);
    if (b.isTexture) fabric(topMat, b); else tint(topMat, b);
  }
  Object.entries(skirts).forEach(([i, g]) => { g.visible = wearingDress && Number(i) === d; g.userData.sync(); });
  tiara.visible = wearingDress && OUTFITS.dresses[d].style === 'gown';
  elfHat.visible = wearingDress ? OUTFITS.dresses[d].style === 'elf' : OUTFITS.shirts[look.shirt].pattern === 'elf';
  tuckBun(elfHat.visible);
  const p = OUTFITS.pants[look.pants];
  Object.entries(pantsSkirts).forEach(([i, g]) => { g.visible = !wearingDress && Number(i) === look.pants; g.userData.sync(); });
  pieces.tuck.visible = wearingDress || p.style === 'skirt'; // her top goes into a skirt, and hangs loose over trousers
  pieces.hem.visible = !pieces.tuck.visible;
  pieces.jeans.visible = !wearingDress && p.style === 'long';
  pieces.leggings.visible = !wearingDress && p.style === 'slim';
  pieces.shorts.visible = !wearingDress && p.style === 'shorts';
  pieces.under.visible = wearingDress || p.style === 'skirt';
  underMat.color.set(wearingDress ? OUTFITS.dresses[d].color : p.color); // little shorts to match
  underMat.emissive.copy(underMat.color);
  pieces.legs.visible = !pieces.jeans.visible && !pieces.leggings.visible;
  if (p.pattern) fabric(shortsMat, pantsTex[look.pants]); else tint(shortsMat, null); // plain denim: as in her picture
  trouserMat.map = trouserMat.emissiveMap = pantsTex[look.pants];
  trouserMat.needsUpdate = true;
  const sh = OUTFITS.shoes[look.shoes];
  pieces.shoes.visible = sh.style === 'sneaker';
  tint(sneakerMat, look.shoes === 0 ? null : sh.color); // the first pair is the pink one in her picture
  trouserEnd.value = BOOT_TOP[sh.style] ?? 0;
  const tights = tightsMats[look.tights] || null;
  pieces.legs.material = tights || ownLegs;
  showShoes(sh.style, sh.color, tights);
}
