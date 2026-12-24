// Painted children for the background: the same school clothes and big heads as the 3D ones, drawn flat.
import { box, dot, line, poly } from '../../mall/paper.js';

const SKIN = '#f7cfb0', NAVY = '#2c437f', HAIR = { blond: '#f2c968', brown: '#8a5a3c', black: '#3a2f38' };
const rad = (deg) => (deg * Math.PI) / 180;
/** From (x, y), `len` further in a direction: 0 is down, 90 is to the right. */
const along = (x, y, deg, len) => [x + Math.sin(rad(deg)) * len, y + Math.cos(rad(deg)) * len];

/**
 * A child about 140 high with the hips at (x, y); standing, the feet are 40 below that.
 * arms, legs: two directions each (left one first): 0 hangs down, 90 points right, 180 up. A leg can be [thigh, shin].
 * armLength: longer for arms stretched up past the head. lean: turns the whole child. look: shifts the face to a side, -1..1. style: 'boy', 'tails', 'bun', 'long' or 'pony'.
 */
export function kid(g, x, y, { style = 'boy', hair = 'brown', arms = [-20, 20], legs = [-4, 4], lean = 0, look = 0, ribbon = '#ff5f98', size = 1, armLength = 32 }) {
  const boy = style === 'boy', col = HAIR[hair];
  g.save();
  g.translate(x, y); g.rotate(rad(lean)); g.scale(size, size);
  // hair behind the head
  if (style === 'long') box(g, col, -31, -98, 62, 66, 24);
  if (style === 'tails') [-1, 1].forEach((s) => { dot(g, col, s * 38, -66, 11, 20); dot(g, ribbon, s * 32, -82, 6); });
  if (style === 'pony') { dot(g, col, -34 * (look || 1), -78, 13, 24); dot(g, ribbon, -27 * (look || 1), -94, 7); }
  if (style === 'bun') { dot(g, col, 0, -112, 14); dot(g, ribbon, 0, -102, 11, 4); }
  legs.forEach((l, i) => {
    const [a, b] = Array.isArray(l) ? l : [l, l], hx = i ? 8 : -8;
    const [kx, ky] = along(hx, 0, a, 19), [fx, fy] = along(kx, ky, b, 17);
    line(g, SKIN, 12, hx, 0, kx, ky, fx, fy);
    if (!boy) { line(g, '#ffffff', 12, ...along(kx, ky, b, 9), fx, fy); dot(g, '#2a2630', fx + 2, fy + 2, 9, 6); }
    if (boy) line(g, '#8b93a3', 16, hx, 0, ...along(hx, 0, a, 13));
  });
  const arm = (i) => {
    const s = i ? 1 : -1, [ex, ey] = along(s * 13, -36, arms[i], armLength);
    line(g, SKIN, 10, s * 13, -36, ex, ey);
    line(g, '#ffffff', 13, s * 13, -36, ...along(s * 13, -36, arms[i], 9));
  };
  if (boy) { box(g, '#ffffff', -17, -46, 34, 46, 11); box(g, '#8b93a3', -17, -7, 34, 12, 5); } else {
    poly(g, NAVY, -14, -44, 14, -44, 26, 13, -26, 13);
    g.save(); g.clip(); // the check of the school dress
    for (let i = -26; i < 28; i += 11) { line(g, 'rgba(255,255,255,.35)', 2.5, i, -46, i, 14); line(g, 'rgba(255,255,255,.35)', 2.5, -28, i - 14, 28, i - 14); }
    g.restore();
    poly(g, '#ffffff', -13, -46, 13, -46, 0, -33);
  }
  arm(0); arm(1);
  // the head
  const f = look * 9;
  dot(g, col, 0, -73, 33, 32);
  dot(g, SKIN, f * 0.5, -66, 28, 25);
  g.save();
  g.beginPath(); g.ellipse(0, -73, 33, 32, 0, 0, Math.PI * 2); g.clip();
  if (boy) poly(g, col, -36, -72, -36, -108, 36, -108, 36, -72, 24, -80, 14, -74, 2, -82, -10, -74, -22, -81);
  else { dot(g, col, -17 + f, -94, 25, 19); dot(g, col, 21 + f, -95, 21, 18); }
  g.restore();
  [-1, 1].forEach((s) => {
    dot(g, '#3a2620', s * 11 + f, -64, 4.6, 6.6); dot(g, '#ffffff', s * 11 + f + 1.6, -66.5, 1.8);
    dot(g, 'rgba(255,120,130,.35)', s * 19 + f, -54, 5, 3.5);
  });
  g.fillStyle = '#b8434f'; g.beginPath(); g.arc(f, -54, 6, 0, Math.PI); g.fill();
  g.restore();
}
