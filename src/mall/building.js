// The building around the shops: floors, walls, roofs, the garage under the upstairs shops and the big
// sign. It is cut open at the front like a doll's house, so the walls between shops only hang down from
// the ceiling there and she walks underneath.
import { starPath, heartPath } from '../core/helpers.js';
import { paper, paperFloor, block, box, dot, line } from './paper.js';
import { BACK, FRONT, LEFT, RIGHT, LIFT, UP, SHOP_W, SHOP_H } from './layout.js';

const TEAL = '#2f9c95', CREAM = '#fff3dc', PLUM = '#4a3f6b';
const DOORWAY = 2.3;
const DEPTH = FRONT - BACK, MID = (FRONT + BACK) / 2;

/** A wall seen from its end: whole, or only the part above a doorway. */
function wall(mall, x, y, open) {
  const from = open ? y + DOORWAY : y;
  block(mall, 0.16, y + SHOP_H - from, 0.1, x, from, FRONT - 0.05, CREAM);
  if (open) block(mall, 0.22, 0.07, 0.12, x, from - 0.02, FRONT - 0.05, TEAL);
}
function slab(mall, x0, x1, y, h = UP - SHOP_H) {
  block(mall, x1 - x0, h, DEPTH, (x0 + x1) / 2, y, MID, TEAL);
  block(mall, x1 - x0, 0.06, 0.03, (x0 + x1) / 2, y + h - 0.06, FRONT + 0.01, CREAM);
}

export function buildBuilding(mall) {
  // what's under the street and the ground floor
  paper(mall, 50, 3, 0, -3, FRONT, (g, w, h) => {
    box(g, '#c48a63', 0, 0, w, h); box(g, '#8c7aa6', 0, 0, w, 14); box(g, '#a87250', 0, 60, w, h);
    for (let i = 0; i < 150; i++) dot(g, i % 2 ? '#d9a27a' : '#94613f', (i * 397) % w, 32 + ((i * 61) % 240), 5 + (i % 4) * 3, 4 + (i % 3) * 2);
  }, { sharp: 60 });

  // the garage under the upstairs shops
  const gw = RIGHT - LIFT.x1;
  paper(mall, gw, SHOP_H, LIFT.x1 + gw / 2, 0, BACK, (g, w, h) => {
    box(g, '#6f7fa6', 0, 0, w, h); box(g, '#5e6d94', 0, h - 90, w, 90); box(g, '#ffd23f', 0, h - 98, w, 8);
    for (let x = 60; x < w; x += 300) { box(g, '#fff6c9', x + 40, 26, 120, 12, 6); box(g, '#8393ba', x - 40, 0, 40, h); }
    [['#ff7a9a', 130], ['#ffd23f', 430], ['#6fd6c0', 730]].forEach(([c, x]) => {
      box(g, 'rgba(255,255,255,.9)', x + 34, h - 128, 92, 44, 18); box(g, '#2f3a5c', x + 42, h - 120, 76, 34, 12);
      box(g, c, x, h - 88, 170, 52, 20);
      dot(g, '#fff6c9', x + 20, h - 64, 11); dot(g, '#fff6c9', x + 150, h - 64, 11);
      box(g, '#25253a', x + 14, h - 42, 30, 34, 8); box(g, '#25253a', x + 126, h - 42, 30, 34, 8); box(g, '#ffffff', x + 62, h - 58, 46, 14, 4);
    });
  }, { sharp: 120 });
  paperFloor(mall, gw, DEPTH, LIFT.x1 + gw / 2, 0, MID, (g, w, h) => {
    box(g, '#535f82', 0, 0, w, h);
    for (let x = 90; x < w; x += 300) line(g, '#fff', 6, x, 0, x - 30, h);
  });

  // floors, ceilings and roofs (the shaft stays open)
  slab(mall, LEFT - 0.1, LIFT.x0, SHOP_H);
  slab(mall, LIFT.x1, RIGHT + 0.1, SHOP_H);
  slab(mall, LIFT.x0 - 0.1, RIGHT + 0.1, UP + SHOP_H);
  // walls
  wall(mall, LEFT, 0, true);
  wall(mall, LEFT + SHOP_W, 0, true);
  wall(mall, LIFT.x0, 0, true);
  wall(mall, LIFT.x0, UP, false);
  wall(mall, LIFT.x1, 0, false);
  wall(mall, LIFT.x1, UP, true);
  wall(mall, LIFT.x1 + SHOP_W, UP, true);
  wall(mall, RIGHT, UP, false);
  wall(mall, RIGHT, 0, false);
  block(mall, 0.16, UP - SHOP_H, 0.1, LIFT.x0, SHOP_H, FRONT - 0.05, TEAL);

  // over the way in from the street
  paper(mall, 1.3, 0.62, LEFT - 0.62, 2.3, FRONT - 0.3, (g, w, h) => {
    for (let i = 0; i < 5; i++) { box(g, i % 2 ? '#ffffff' : '#ff74a6', i * w / 5, 0, w / 5, h - 14); dot(g, i % 2 ? '#ffffff' : '#ff74a6', (i + 0.5) * w / 5, h - 14, w / 10, 13); }
  });

  // the roof garden over the ground floor, with the big sign
  paper(mall, 8.6, 0.8, -2.4, UP, BACK + 0.3, (g, w, h) => {
    for (let x = 30, i = 0; x < w; x += 72, i++) { dot(g, i % 2 ? '#4fae8b' : '#6cc49a', x, 46, 46, 36); dot(g, ['#ff9ec4', '#ffd23f', '#ffffff'][i % 3], x + 8, 30, 8); dot(g, ['#ffd23f', '#ffffff', '#ff9ec4'][i % 3], x - 20, 42, 7); }
    box(g, CREAM, 0, 52, w, 28, 6);
  }, { sharp: 130 });
  paper(mall, 3.12, 1.2, -3.1, UP + 0.02, BACK + 0.6, (g) => {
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
  paper(mall, gw + 2, 0.7, (LIFT.x0 + RIGHT) / 2, UP + SHOP_H + 0.3, FRONT - 0.2, (g, w) => {
    line(g, PLUM, 4, 0, 8, w, 8);
    ['#ff74a6', '#ffd23f', '#8fe0d6', '#c3a2ff'].forEach((c, k) => {
      for (let x = 20 + k * 46; x < w - 30; x += 184) { g.fillStyle = c; g.beginPath(); g.moveTo(x, 8); g.lineTo(x + 34, 8); g.lineTo(x + 17, 52); g.fill(); }
    });
    g.fillStyle = '#ffffff';
    for (let x = 37; x < w - 30; x += 184) starPath(g, x, 22, 8);
  }, { sharp: 100 });
}
