// The street at the left end: sky, the town behind, the road and the pavement.
import { paper, paperFloor, box, dot, line } from './paper.js';
import { FRONT, LEFT } from './layout.js';

const START = -22; // the street goes on past the edge of the screen

function tree(g, x, y, s, color) {
  box(g, '#9a6a4a', x - 7 * s, y - 90 * s, 14 * s, 90 * s);
  dot(g, color, x, y - 120 * s, 48 * s, 56 * s);
  dot(g, 'rgba(255,255,255,.18)', x - 14 * s, y - 138 * s, 22 * s, 24 * s);
}

export function buildStreet(mall) {
  // a warm afternoon sky, a paper town and a hedge, each a bit further away
  paper(mall, 80, 34, 0, -10, -16, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#6fc7e8'); sky.addColorStop(0.6, '#c9eef2'); sky.addColorStop(1, '#ffe9cf');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) {
      const x = 300 + i * 670, y = 900 + ((i * 7) % 5) * 170;
      box(g, 'rgba(255,255,255,.9)', x, y, 340, 80, 40); box(g, 'rgba(255,255,255,.9)', x + 70, y - 60, 190, 110, 55);
    }
  }, { sharp: 24 });
  paper(mall, 56, 8, 0, -0.6, -9, (g, w, h) => {
    const cols = ['#a9d8dc', '#b7dfe0', '#9fcfd6', '#c3e4e2'];
    for (let x = 0, i = 0; x < w; i++) {
      const bw = 170 + ((i * 53) % 130), bh = 260 + ((i * 97) % 380);
      box(g, cols[i % 4], x, h - bh, bw, bh);
      for (let wy = h - bh + 34; wy < h - 60; wy += 62) for (let wx = x + 24; wx < x + bw - 30; wx += 46) box(g, 'rgba(255,255,255,.5)', wx, wy, 22, 32, 4);
      x += bw + 8;
    }
  }, { sharp: 40 });
  paper(mall, 44, 3.4, 0, -0.1, -3.2, (g, w, h) => {
    for (let x = 60, i = 0; x < w; x += 210, i++) tree(g, x, h - 40, 1.1 + (i % 3) * 0.25, ['#4fae8b', '#6cc49a', '#3f9c80'][i % 3]);
    for (let x = 0; x < w; x += 70) dot(g, '#58b58f', x, h - 6, 60, 52);
  }, { sharp: 80 });

  // the road, and the pavement she walks on
  const w = LEFT - START, mid = (LEFT + START) / 2;
  paperFloor(mall, w, 1.75, mid, 0, -0.875, (g, W, H) => {
    box(g, '#6a6480', 0, 0, W, H);
    for (let x = 20; x < W; x += 150) box(g, '#fff6df', x, 26, 80, 10, 5);
  });
  paperFloor(mall, w, FRONT, mid, 0.002, FRONT / 2, (g, W, H) => {
    box(g, '#f3dcc0', 0, 0, W, H); box(g, '#fff3e0', 0, 0, W, 14);
    for (let x = 0; x < W; x += 80) line(g, '#e2c5a3', 3, x, 14, x, H);
    line(g, '#e2c5a3', 3, 0, 72, W, 72);
  });

  // a street lamp
  paper(mall, 1.0, 3.0, -12.6, 0, -0.1, (g, W, H) => {
    box(g, '#4a3f6b', 45, 40, 10, H - 40, 5); box(g, '#4a3f6b', 32, H - 16, 36, 16, 6);
    dot(g, '#fff3b8', 50, 34, 30); dot(g, '#ffffff', 42, 26, 9); box(g, '#4a3f6b', 28, 0, 44, 10, 5);
  });

}
