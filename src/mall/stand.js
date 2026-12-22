// The free place left of the elevator: an empty market stand with a "coming soon" sign. A new shop takes this
// place later. Nothing to tap yet, she just walks past.
import { starPath } from '../core/helpers.js';
import { paper, paperFloor, box, dot, line, poly } from './paper.js';
import { BACK, FRONT, SHOP_W, SHOP_H, STAND } from './layout.js';

export function buildStand(mall) {
  paper(mall, SHOP_W, SHOP_H, STAND.x, 0, BACK, (g, w, h) => {
    box(g, '#cfeee6', 0, 0, w, h);
    for (let x = 0; x < w; x += 46) box(g, '#dbf4ee', x, 0, 23, h);
    box(g, '#a5dccf', 0, h - 70, w, 70); box(g, '#ffffff', 0, h - 76, w, 8);
    g.fillStyle = '#ffffff';
    [[40, 90], [420, 80], [30, 190], [432, 180]].forEach(([x, y]) => starPath(g, x, y, 12));
  }, { solid: true });
  paperFloor(mall, SHOP_W, FRONT - BACK, STAND.x, 0.003, (FRONT + BACK) / 2, (g, w, h) => {
    for (let y = 0; y < h / 50; y++) for (let x = 0; x < w / 50; x++) box(g, (x + y) % 2 ? '#f2e6d3' : '#fff8ec', x * 50, y * 50, 50, 50);
  });
  // the stand: striped roof on two poles, the sign, and an empty counter
  paper(mall, 3.6, 2.75, STAND.x, 0, -0.35, (g, w, h) => {
    box(g, '#c98f5d', 34, 40, 13, h - 40); box(g, '#c98f5d', w - 47, 40, 13, h - 40);
    const n = 9, s = w / n;
    for (let i = 0; i < n; i++) { const c = i % 2 ? '#ffffff' : '#ff9f43'; box(g, c, i * s, 8, s + 0.5, 42); dot(g, c, (i + 0.5) * s, 50, s / 2, 17); }
    box(g, '#e07f22', 0, 0, w, 12, 6);
    line(g, '#8a5a3b', 4, 100, 60, 100, 92); line(g, '#8a5a3b', 4, w - 100, 60, w - 100, 92);
    box(g, '#4a3f6b', 56, 86, w - 112, 88, 18); box(g, '#fff6c9', 63, 93, w - 126, 74, 13);
    g.font = '900 33px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ff5f98'; g.fillText('COMING', w / 2, 114); g.fillStyle = '#7a5aa6'; g.fillText('SOON', w / 2, 148);
    g.fillStyle = '#ffd23f'; starPath(g, 96, 148, 13); starPath(g, w - 96, 148, 13);
    // counter
    box(g, '#b9763a', 14, h - 98, w - 28, 14, 6); box(g, '#e0a46c', 24, h - 85, w - 48, 85, 4);
    for (let x = 34; x < w - 60; x += 49) box(g, '#edbb88', x, h - 74, 40, 62, 6);
  });
  // boxes and a paint pot: someone is getting it ready
  paper(mall, 1.0, 0.95, STAND.x + 1.65, 0, -0.1, (g, w, h) => {
    box(g, '#d9a066', 8, h - 52, 60, 52, 4); box(g, '#f0d3a4', 32, h - 52, 12, 52); box(g, '#e6b57f', 18, h - 90, 42, 38, 4); box(g, '#f8e3be', 34, h - 90, 10, 38);
    box(g, '#c9ced6', 72, h - 28, 24, 28, 4); box(g, '#ff74a6', 72, h - 28, 24, 9, 4); line(g, '#8a5a3b', 4, 88, h - 30, 95, h - 54); poly(g, '#ff74a6', 78, h - 20, 86, h - 20, 82, h - 8);
  });
}
