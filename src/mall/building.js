// The building around the shops: floors, walls, roofs and the big sign. It is cut open at the front like a doll's house, so the walls between shops only hang down from
// the ceiling there and she walks underneath.
import { starPath, heartPath } from '../core/helpers.js';
import { paper, block, box, dot, line } from './paper.js';
import { BACK, FRONT, LEFT, RIGHT, LIFT, PARK_R, UP, SHOP_W, SHOP_H } from './layout.js';

const TEAL = '#2f9c95', CREAM = '#fff3dc', PLUM = '#4a3f6b';
const DOORWAY = 2.3;

/** A wall seen from its end: whole, or only the part above a doorway. */
function wall(mall, x, y, open) {
  const from = open ? y + DOORWAY : y;
  block(mall, 0.16, y + SHOP_H - from, 0.1, x, from, FRONT - 0.05, CREAM);
  if (open) block(mall, 0.22, 0.07, 0.12, x, from - 0.02, FRONT - 0.05, TEAL);
}
function slab(mall, x0, x1, y, back = BACK) {
  const h = UP - SHOP_H;
  block(mall, x1 - x0, h, FRONT - back, (x0 + x1) / 2, y, (FRONT + back) / 2, TEAL);
  block(mall, x1 - x0, 0.06, 0.03, (x0 + x1) / 2, y + h - 0.06, FRONT + 0.01, CREAM);
}

export function buildBuilding(mall) {
  // what's under the street and the ground floor
  paper(mall, 50, 3, 0, -3, FRONT, (g, w, h) => {
    box(g, '#c48a63', 0, 0, w, h); box(g, '#8c7aa6', 0, 0, w, 14); box(g, '#a87250', 0, 60, w, h);
    for (let i = 0; i < 150; i++) dot(g, i % 2 ? '#d9a27a' : '#94613f', (i * 397) % w, 32 + ((i * 61) % 240), 5 + (i % 4) * 3, 4 + (i % 3) * 2);
  }, { sharp: 60 });

  // floors, ceilings and roofs. In front of the elevator there's only a landing: the shaft goes up behind it
  slab(mall, LEFT - 0.1, LIFT.x0, SHOP_H);
  slab(mall, LIFT.x0, LIFT.x1, SHOP_H, LIFT.front);
  slab(mall, LIFT.x1, RIGHT + 0.1, SHOP_H);
  slab(mall, LIFT.x0 - 0.1, RIGHT + 0.1, UP + SHOP_H);
  // walls
  wall(mall, LEFT, 0, true);
  wall(mall, PARK_R, 0, true);
  wall(mall, LIFT.x0, 0, true);
  wall(mall, LIFT.x0, UP, false);
  wall(mall, LIFT.x1, 0, true);
  wall(mall, LIFT.x1, UP, true);
  wall(mall, LIFT.x1 + SHOP_W, 0, true);
  wall(mall, LIFT.x1 + SHOP_W, UP, true);
  wall(mall, RIGHT, UP, false);
  wall(mall, RIGHT, 0, false);

  // the roof garden over the ground floor, with the big sign
  paper(mall, LIFT.x0 - LEFT - 0.2, 0.8, (LIFT.x0 + LEFT) / 2, UP, BACK + 0.3, (g, w, h) => {
    for (let x = 30, i = 0; x < w; x += 72, i++) { dot(g, i % 2 ? '#4fae8b' : '#6cc49a', x, 46, 46, 36); dot(g, ['#ff9ec4', '#ffd23f', '#ffffff'][i % 3], x + 8, 30, 8); dot(g, ['#ffd23f', '#ffffff', '#ff9ec4'][i % 3], x - 20, 42, 7); }
    box(g, CREAM, 0, 52, w, 28, 6);
  }, { sharp: 130 });
  paper(mall, 3.12, 1.2, -4.9, UP + 0.02, BACK + 0.6, (g) => {
    const w = 520;
    g.scale(0.6, 0.6);
    box(g, PLUM, 60, 120, 12, 80); box(g, PLUM, w - 72, 120, 12, 80);
    box(g, PLUM, 0, 12, w, 150, 40); box(g, '#ff74a6', 9, 21, w - 18, 132, 32);
    for (let i = 0; i < 17; i++) { dot(g, i % 2 ? '#fff6c9' : '#ffd23f', 36 + i * 28, 32, 5); dot(g, i % 2 ? '#ffd23f' : '#fff6c9', 36 + i * 28, 143, 5); }
    // a shopping bag at each end
    [56, w - 56].forEach((x, i) => {
      g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(x, 66, 15, Math.PI, 0); g.stroke();
      box(g, i ? '#ffd23f' : '#8fe0d6', x - 29, 66, 58, 58, 8);
      g.fillStyle = '#fff'; heartPath(g, x, 78, 32);
    });
    g.font = '900 104px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    [...'MALL'].forEach((c, i) => {
      const x = w / 2 + (i - 1.5) * 82 + (i ? 4 : -8);
      g.lineWidth = 14; g.strokeStyle = PLUM; g.strokeText(c, x, 92);
      g.fillStyle = ['#ffffff', '#ffe066', '#ffffff', '#ffe066'][i]; g.fillText(c, x, 92);
    });
  });
  // little flags along the top roof
  paper(mall, RIGHT - LIFT.x0, 0.7, (LIFT.x0 + RIGHT) / 2, UP + SHOP_H + 0.3, FRONT - 0.2, (g, w) => {
    line(g, PLUM, 4, 0, 8, w, 8);
    ['#ff74a6', '#ffd23f', '#8fe0d6', '#c3a2ff'].forEach((c, k) => {
      for (let x = 20 + k * 46; x < w - 30; x += 184) { g.fillStyle = c; g.beginPath(); g.moveTo(x, 8); g.lineTo(x + 34, 8); g.lineTo(x + 17, 52); g.fill(); }
    });
    g.fillStyle = '#ffffff';
    for (let x = 37; x < w - 30; x += 184) starPath(g, x, 22, 8);
  }, { sharp: 100 });
}
