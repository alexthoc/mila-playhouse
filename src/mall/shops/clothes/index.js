// The clothes shop: the clothes that cost coins, to try on. This is the only place to buy them, and once
// bought they are gone from the shop and in her closet at home.
import * as THREE from 'three';
import { OUTFITS } from '../../../customize/catalog/clothes.js';
import { applyOutfit, putOnTights } from '../../../customize/clothes.js';
import { look } from '../../../customize/look.js';
import { isLocked } from '../../../customize/shop.js';
import { svgFor } from '../../../customize/icons.js';
import { heartPath } from '../../../core/helpers.js';
import { burst } from '../../../core/sparkles.js';
import { girl, hop } from '../../../girl/girl.js';
import { box, dot, line, poly } from '../../paper.js';
import { shopPanel } from '../../shop.js';
import { likeMom } from '../../../family/dress-up.js';

const KINDS = { dresses: ['dress', 'dress'], shirts: ['shirt', 'shirt'], pants: ['pants', 'pants'], shoes: ['shoe', 'shoes'], tights: ['tights', 'tights'] }; // list: [picture, field in look]
const items = () => Object.entries(KINDS).flatMap(([list, [kind]]) => OUTFITS[list]
  .map((item, i) => ({ ...item, list, index: i, svg: svgFor(kind, { ...item, rumi: false }) }))
  .filter((item) => isLocked(item.list, item)));
const isWorn = ({ list, index }) => look[KINDS[list][1]] === index && (look.dress < 0 || list === 'dresses' || list === 'shoes' || list === 'tights');

// Trying on: she wears it only while the shop is open. It is never saved, and when she's done she is back in
// her own clothes. What she buys waits for her in the closet at home.
const WEAR = ['shirt', 'pants', 'dress', 'shoes', 'tights'];
let own = null; // what she came in wearing
function tryOn({ list, index }) {
  if (!own) own = Object.fromEntries(WEAR.map((k) => [k, look[k]]));
  if (list === 'tights') putOnTights(index); else look[KINDS[list][1]] = index;
  if (list === 'shirts' || list === 'pants') look.dress = -1;
  applyOutfit();
  burst(girl.position.clone().add(new THREE.Vector3(0, 0.05, 0)), 16);
  hop();
}
function backToOwn() {
  if (!own) return;
  Object.assign(look, own);
  own = null;
  applyOutfit();
}

// everything bought: an empty rail with a heart
const SOLD_OUT = `<svg viewBox="0 0 200 150"><g fill="none" stroke="#b9a6d3" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
  <path d="M20 142V22H180V142"/>${[60, 100, 140].map((x) => `<path stroke-width="4" d="M${x} 22v12l-16 12h32l-16-12"/>`).join('')}</g>
  <path fill="#ff74a6" d="M100 128C70 106 66 94 66 84a17 17 0 0 1 34-5a17 17 0 0 1 34 5c0 10-4 22-34 44z"/></svg>`;

const render = shopPanel('mall-clothes', {
  title: 'So pretty!',
  items, isWorn, tryOn, empty: SOLD_OUT,
  onPick(item) { tryOn(item); render(); },
});

function hanger(g, x, y) {
  g.strokeStyle = '#8c7aa6'; g.lineWidth = 3; g.beginPath(); g.arc(x, y + 4, 5, Math.PI, Math.PI * 2.4); g.stroke();
  line(g, '#8c7aa6', 3, x - 18, y + 20, x, y + 10, x + 18, y + 20);
}
function dress(g, x, y, c, c2, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  poly(g, c, -14, 16, -6, 14, 0, 22, 6, 14, 14, 16, 12, 44, 32, 96, -32, 96, -12, 44);
  box(g, c2, -13, 42, 26, 6, 3); poly(g, c2, -30, 90, 30, 90, 32, 96, -32, 96);
  g.restore();
}
function tee(g, x, y, c, c2) {
  poly(g, c, x - 15, y + 16, x - 6, y + 14, x, y + 19, x + 6, y + 14, x + 15, y + 16, x + 32, y + 34, x + 22, y + 44, x + 16, y + 38, x + 16, y + 72, x - 16, y + 72, x - 16, y + 38, x - 22, y + 44, x - 32, y + 34);
  g.fillStyle = c2; heartPath(g, x, y + 36, 20);
}

export default {
  id: 'clothes',
  awning: ['#b07ae0', '#ffe3f0'],
  sign(g) { dress(g, 0, -92, '#ff74a6', '#ffd23f', 1.7); },
  wall(g, w, h) {
    box(g, '#ffd6e6', 0, 0, w, h);
    g.fillStyle = '#ffe3ef';
    for (let r = 0; r < 6; r++) for (let x = (r % 2) * 32 + 20; x < w; x += 64) heartPath(g, x, 16 + r * 44, 18);
    box(g, '#ffffff', 0, h - 40, w, 40); box(g, '#e8b6d2', 0, h - 44, w, 6);
    // a rail of clothes
    line(g, '#8c7aa6', 7, 22, 100, 212, 100); line(g, '#8c7aa6', 7, 26, 100, 26, h - 6); line(g, '#8c7aa6', 7, 208, 100, 208, h - 6);
    [58, 116, 174].forEach((x) => hanger(g, x, 98));
    dress(g, 58, 100, '#6cc8f5', '#ffffff'); tee(g, 116, 100, '#ffd23f', '#ff74a6'); dress(g, 174, 100, '#ff8fb8', '#ffe066');
    // shoes underneath
    [['#e3264a', 62], ['#9b7bff', 112], ['#ffd23f', 160]].forEach(([c, x]) => { box(g, c, x - 20, h - 62, 26, 16, 7); box(g, c, x - 6, h - 57, 26, 11, 5); });
    // a big mirror with lights round it
    box(g, '#b07ae0', 262, 66, 176, 176, 26); box(g, '#dff4fb', 276, 80, 148, 148, 16); poly(g, 'rgba(255,255,255,.7)', 290, 228, 346, 80, 372, 80, 316, 228);
    for (let i = 0; i < 7; i++) dot(g, '#fff3b8', 278 + i * 24, 73, 5);
  },
  floor(g, w, h) {
    box(g, '#f3e2ff', 0, 0, w, h);
    for (let x = -h; x < w; x += 60) { line(g, '#e2c8f5', 3, x, 0, x + h, h); line(g, '#e2c8f5', 3, x + h, 0, x, h); }
    dot(g, '#ff9ec4', 155, 170, 95, 56); dot(g, '#ffc2dc', 155, 170, 76, 43); // a round rug where she stands
  },
  build(shop) {
    shop.counter((g, w, h) => {
      const top = 62;
      // the till and a shopping bag
      box(g, '#4a3f6b', 14, top - 34, 52, 34, 6); box(g, '#8fe0d6', 20, top - 50, 40, 20, 4); [24, 36, 48].forEach((x) => box(g, '#ffe066', x, top - 22, 8, 8, 2));
      g.strokeStyle = '#ff74a6'; g.lineWidth = 4; g.beginPath(); g.arc(184, top - 38, 10, Math.PI, 0); g.stroke();
      box(g, '#ff74a6', 164, top - 38, 40, 38, 4); g.fillStyle = '#fff'; heartPath(g, 184, top - 30, 20);
      box(g, '#8f5cc4', 0, top, w, 14, 6); box(g, '#ffffff', 6, top + 12, w - 12, h - top - 12, 4);
      for (let i = 0; i < 3; i++) { box(g, '#f6e8ff', 16 + i * 66, top + 26, 56, h - top - 42, 12); g.fillStyle = i % 2 ? '#ff9ec4' : '#c3a2ff'; heartPath(g, 44 + i * 66, top + 40, 36); }
    }, 2.2, 1.58);
    shop.keeper(likeMom({ name: 'clothes', hair: '#453a44', style: 'long', dress: '#ff74a6', flowers: '#ffffff' }));
    shop.station({
      panel: 'mall-clothes', frameH: 2.0, targetY: 0.85, leave: backToOwn,
      bubble(g) { dress(g, 0, -82, '#ff74a6', '#ffd23f', 1.45); },
    });
  },
};
