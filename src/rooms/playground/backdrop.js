// Everything in the playground that is only to look at, painted flat like the mall: the sky, the street behind the
// steel fence, the grass, the other children on their swings and climbing frame, and the front of the school.
import { paper, paperFloor, block, box, dot, line, poly } from '../../mall/paper.js';
import { heartPath, starPath } from '../../core/helpers.js';
import { FENCE, FRONT, GATE_X, SCHOOL, SEESAW_X, SLIDE_X, BENCH_X, THINGS } from './layout.js';
import { kid } from './kids.js';

const WIDE = 30;
export const GATE_W = 1.9, FENCE_H = 1.55;
const STEEL = '#7f8da3', STEEL_LIGHT = '#aab6c8';

/** A stretch of steel bars from x0 to x1 (in the sheet's pixels), standing on `ground`. */
export function bars(g, x0, x1, ground, h) {
  for (let x = x0 + 8; x < x1; x += 17) { line(g, STEEL, 5, x, ground - h + 8, x, ground - 6); line(g, STEEL_LIGHT, 1.6, x - 1, ground - h + 8, x - 1, ground - 8); dot(g, STEEL, x, ground - h + 5, 4.5); }
  [h - 24, 20].forEach((y) => { box(g, STEEL, x0, ground - y - 5, x1 - x0, 10, 3); box(g, STEEL_LIGHT, x0, ground - y - 4, x1 - x0, 3); });
}
function tree(g, x, ground, s, color) {
  box(g, '#9a6a4a', x - 8 * s, ground - 100 * s, 16 * s, 100 * s);
  dot(g, color, x, ground - 140 * s, 62 * s, 60 * s); dot(g, color, x - 38 * s, ground - 112 * s, 38 * s, 34 * s); dot(g, color, x + 38 * s, ground - 114 * s, 38 * s, 34 * s);
  dot(g, 'rgba(255,255,255,.18)', x - 18 * s, ground - 162 * s, 24 * s, 20 * s);
}
function house(g, x, ground, w, h, wall, roof) {
  box(g, wall, x, ground - h, w, h); poly(g, roof, x - 14, ground - h, x + w / 2, ground - h - 70, x + w + 14, ground - h);
  [0.2, 0.62].forEach((k) => { box(g, '#ffffff', x + w * k - 4, ground - h + 24, 40, 44, 5); box(g, '#bfe6ff', x + w * k, ground - h + 28, 32, 36, 3); });
  box(g, '#8a5a3b', x + w * 0.42, ground - 62, 30, 62, 5);
}

function street(yard) {
  paper(yard, 60, 26, 0, -7, -16, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#6cc4f0'); sky.addColorStop(0.62, '#cdeefa'); sky.addColorStop(1, '#f3fbe8');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) {
      const x = 200 + i * 520, y = 900 + ((i * 7) % 5) * 130;
      box(g, 'rgba(255,255,255,.92)', x, y, 300, 72, 36); box(g, 'rgba(255,255,255,.92)', x + 62, y - 50, 165, 100, 50);
    }
    for (let i = 0; i < 14; i++) dot(g, i % 2 ? '#a5dba0' : '#b9e4ab', i * 460, h - 640, 420, 170 + (i % 3) * 40);
    box(g, '#b9e4ab', 0, h - 660, w, 660);
  }, { sharp: 30, solid: true });
  // houses and trees across the road
  paper(yard, 38, 4.2, 0, 0, -6.6, (g, w, h) => {
    const cols = [['#ffe3c4', '#e8836f'], ['#d9ecf7', '#7d9cc9'], ['#ffd9e4', '#c97a9c'], ['#fff3c9', '#d99a5b']];
    for (let x = 40, i = 0; x < w; x += 390, i++) { house(g, x, h, 190, 150 + (i % 3) * 26, ...cols[i % 4]); tree(g, x + 285, h, 1.05 + (i % 3) * 0.2, ['#6cc48a', '#59b57e', '#86cf86'][i % 3]); }
  }, { sharp: 60 });
  paperFloor(yard, 40, 3.2, 0, -0.012, -5, (g, w, h) => {
    box(g, '#e9dcc8', 0, 0, w, h); box(g, '#767c8c', 0, 60, w, 190); box(g, '#f7efe2', 0, 250, w, 8);
    for (let x = 20; x < w; x += 160) box(g, '#ffffff', x, 150, 84, 9, 4);
  });
}

function ground(yard) {
  const X = (x) => (x + WIDE / 2) * 100, D = FRONT - FENCE, Z = (z) => (z - FENCE) * 100;
  paperFloor(yard, WIDE, D, 0, 0, (FRONT + FENCE) / 2, (g, w, h) => {
    box(g, '#93d77f', 0, 0, w, h);
    for (let i = 0; i < 420; i++) dot(g, i % 2 ? '#83ca72' : '#a5e08f', (i * 397) % w, (i * 151) % h, 16, 4);
    // the path: in at the gate and along to the school
    box(g, '#f1dcb8', X(GATE_X) - 78, 0, 156, h - 40, 30); box(g, '#f1dcb8', X(GATE_X) - 700, Z(0.12), w, h - Z(0.12) - 20, 30);
    box(g, '#f1dcb8', X(SCHOOL.door) - 90, Z(SCHOOL.front), 180, 150);
    for (let x = 30; x < w; x += 95) dot(g, '#e2c79d', x, Z(0.4) + ((x * 7) % 60), 14, 4);
    // soft red ground under the slide and the seesaw, and their shadows
    [[SLIDE_X - 2, SLIDE_X + 2.15], [SEESAW_X - 1.6, SEESAW_X + 1.6]].forEach(([a, b]) => box(g, '#ef9a80', X(a), Z(-0.95), (b - a) * 100, 122, 34));
    const shadow = 'rgba(70,40,70,.2)';
    dot(g, shadow, X(SLIDE_X), Z(THINGS), 175, 26); dot(g, shadow, X(SEESAW_X), Z(THINGS), 125, 20); dot(g, shadow, X(BENCH_X), Z(THINGS), 82, 26);
    // under the painted playsets
    dot(g, shadow, X(-3.1), Z(-2.45), 170, 14); dot(g, shadow, X(1.9), Z(-2.75), 150, 14); dot(g, shadow, X(-8.75), Z(-2.2), 95, 14);
  });
  // the earth below, where the ground is cut open
  paper(yard, WIDE, 3, 0, -3, FRONT, (g, w) => {
    box(g, '#c48a63', 0, 0, w, 300); box(g, '#7cc76b', 0, 0, w, 16); box(g, '#a87250', 0, 66, w, 300);
    for (let x = 0; x < w; x += 44) dot(g, '#7cc76b', x, 15, 25, 9);
    for (let i = 0; i < 110; i++) dot(g, i % 2 ? '#d9a27a' : '#94613f', (i * 397) % w, 38 + ((i * 61) % 240), 5 + (i % 4) * 3, 4 + (i % 3) * 2);
  }, { sharp: 80, solid: true });
}

function fence(yard) {
  const part = (x0, x1) => paper(yard, x1 - x0, FENCE_H + 0.1, (x0 + x1) / 2, 0, FENCE, (g, w, h) => {
    bars(g, 0, w, h, FENCE_H * 100);
    for (let x = 0, i = 0; x < w; x += 52, i++) dot(g, i % 2 ? '#6fc47c' : '#7fcf86', x, h + 4, 36, 22 + (i % 3) * 5);
  }, { sharp: 90 });
  part(-14, GATE_X - GATE_W / 2);
  part(GATE_X + GATE_W / 2, SCHOOL.left + 1.5);
}

// a little paler than what's in front, so what she can use stands out
function further(g, w, h) {
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = 'rgba(222,244,250,.2)'; g.fillRect(0, 0, w, h);
}

function children(yard) {
  // two on the swings
  paper(yard, 4.1, 2.75, -3.1, 0, -2.45, (g, w, h) => {
    const top = 26, red = '#ee6f6f';
    [[60, 22, 98], [w - 60, w - 98, w - 22]].forEach(([x, a, b]) => { line(g, red, 11, x, top, a, h - 6); line(g, red, 11, x, top, b, h - 6); });
    [[142, -24, { style: 'tails', hair: 'black', ribbon: '#ffd23f', legs: [[-62, -40], [-54, -32]], look: -0.4 }], [276, 20, { style: 'boy', hair: 'blond', legs: [[60, 36], [50, 28]], look: 0.5 }]].forEach(([x, deg, look]) => {
      const a = (deg * Math.PI) / 180, len = 172, sx = x + Math.sin(a) * len, sy = top + Math.cos(a) * len;
      g.save(); g.beginPath(); g.rect(0, top, w, h); g.clip(); // the ropes start at the bar
      g.translate(sx, sy); g.rotate(-a);
      [-24, 24].forEach((d) => line(g, '#8893a8', 3.5, d, 0, d, -len - 14));
      box(g, '#4f9fe0', -31, 2, 62, 9, 4);
      g.restore();
      kid(g, sx, sy, { ...look, lean: -deg * 0.8, arms: [-150, 150], armLength: 46 });
    });
    line(g, '#d95a5a', 13, 50, top, w - 50, top);
    further(g, w, h);
  });
  // a climbing tower with monkey bars: one waving from the top, one hanging, one climbing up
  paper(yard, 4, 3.5, 1.9, 0, -2.75, (g, w, h) => {
    const floor = h - 142, blue = '#4f9fe0', yellow = '#ffcb3d';
    [34, 156].forEach((x) => box(g, blue, x - 7, 76, 14, h - 80, 5));
    kid(g, 95, floor - 40, { style: 'long', hair: 'blond', arms: [-148, 60], armLength: 50 });
    box(g, yellow, 26, floor, 138, 13, 5); box(g, '#ff8fb0', 34, floor - 38, 122, 34, 6);
    g.fillStyle = '#ffffff'; [62, 95, 128].forEach((x) => heartPath(g, x, floor - 31, 19));
    poly(g, '#ff8a5c', 10, 82, 95, 14, 180, 82); poly(g, '#ffb08c', 10, 82, 95, 14, 95, 82);
    for (let y = floor + 32; y < h - 8; y += 27) line(g, yellow, 7, 40, y, 150, y);
    kid(g, 95, h - 62, { style: 'boy', hair: 'black', arms: [-140, 150], armLength: 48, legs: [-14, [30, -10]], look: 0.3, size: 0.92 });
    line(g, blue, 11, 156, 130, w - 26, 130); box(g, blue, w - 33, 126, 14, h - 130, 5);
    for (let x = 186; x < w - 40; x += 30) line(g, yellow, 6, x, 124, x, 140);
    kid(g, 268, 240, { style: 'bun', hair: 'brown', ribbon: '#3fa9f5', arms: [-155, 155], armLength: 82, legs: [-16, 12], lean: 4 });
    further(g, w, h);
  });
  // two playing with a ball
  paper(yard, 2.6, 1.9, -8.75, 0, -2.2, (g, w, h) => {
    kid(g, 58, h - 44, { style: 'pony', hair: 'brown', ribbon: '#e8364f', arms: [62, 112], legs: [-12, 10], look: 0.7 });
    kid(g, 204, h - 50, { style: 'boy', hair: 'brown', arms: [-128, -96], legs: [[-14, 12], 14], look: -0.7 });
    dot(g, '#ff6f91', 134, 58, 17); g.fillStyle = '#ffe066'; starPath(g, 134, 58, 11);
    further(g, w, h);
  });
}

function school(yard) {
  const w = 7;
  block(yard, 0.05, 4.3, 2.6, SCHOOL.left + 0.03, 0, SCHOOL.front - 1.31, '#c9684f');
  paper(yard, w, 4.3, SCHOOL.left + w / 2, 0, SCHOOL.front - 0.005, (g, W, h) => {
    box(g, '#f0906f', 0, 0, W, h);
    for (let y = 0, r = 0; y < h; y += 22, r++) for (let x = r % 2 ? -24 : 0; x < W; x += 48) if ((x * 3 + r * 5) % 7 < 2) box(g, '#e6805f', x + 2, y + 2, 44, 18, 3);
    box(g, '#fff3dc', 0, h - 46, W, 46); box(g, '#e2cfae', 0, h - 50, W, 6); box(g, '#fff3dc', 0, 0, 14, h);
    const door = (SCHOOL.door - SCHOOL.left) * 100;
    // the sign over the door
    box(g, '#ffffff', door - 118, 68, 236, 74, 20); box(g, '#3f7fd6', door - 110, 76, 220, 58, 14);
    g.font = '900 42px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    [...'SCHOOL'].forEach((c, i) => { g.fillStyle = ['#ffffff', '#ffe066'][i % 2]; g.fillText(c, door + (i - 2.5) * 33, 107); });
    // windows with paper flowers stuck on them
    [door + 160, door + 330].forEach((x) => {
      box(g, '#ffffff', x - 62, 196, 124, 128, 8); box(g, '#bfe6ff', x - 53, 205, 106, 110, 4);
      poly(g, 'rgba(255,255,255,.5)', x - 40, 315, x + 10, 205, x + 34, 205, x - 16, 315);
      [['#ff7a9a', -28, 292], ['#ffd23f', 2, 298], ['#9b6dff', 30, 290]].forEach(([c, dx, y]) => { for (let k = 0; k < 5; k++) dot(g, c, x + dx + Math.cos(k * 1.257) * 8, y + Math.sin(k * 1.257) * 8, 6); dot(g, '#ffffff', x + dx, y, 4.5); });
      box(g, '#ffffff', x - 3, 200, 6, 120); box(g, '#ffffff', x - 70, 322, 140, 12, 5);
    });
  }, { sharp: 150, solid: true });
  // the edge of the roof
  block(yard, w + 0.3, 0.18, 3, SCHOOL.left + w / 2, 4.3, SCHOOL.front - 1.3, '#b9503f');
}

export function buildBackdrop(yard) {
  street(yard);
  ground(yard);
  fence(yard);
  children(yard);
  school(yard);
}
