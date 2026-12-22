// How a shop plugs into the mall. Each shop is a folder in mall/shops/ that exports one object:
//
//   export default {
//     id: 'coffee',
//     awning: ['#8a5a3b', '#fff3dc'],       the two stripe colours over the front
//     sign(g): the picture on the round sign (centre is 0,0, about 70 wide each way),
//     wall(g, w, h): paints the back wall, floor(g, w, h): paints the floor (100 pixels to a unit),
//     build(shop): puts everything else in,
//   }
// and gets a place with one line in mall/shops/index.js: placeShop(mall, <slot 0-3>, coffee).
//
// build(shop) gets: shop.group (0,0,0 is the middle of its floor, 4.6 wide; +z is towards us), and
//   shop.counter(draw, w, h, dx)  a painted counter (just to look at, she walks past it)
//   shop.keeper(look, dx)         a shopkeeper behind it (look as in family/person.js): tapping them is what
//                                 opens the shop (the bubble over their head is only to look at)
//   shop.station({ dx, panel, bubble, ... })  where she stands and what opens (see core/stations.js)
import * as THREE from 'three';
import { onTick } from '../core/loop.js';
import { registerStation } from '../core/stations.js';
import { buildPerson } from '../family/person.js';
import { makeBadge } from '../objects/props.js';
import { ui, registerPanel } from '../ui/panel.js';
import { shopButton, cancelAsking } from '../customize/shop.js';
import { paper, paperFloor, box, dot } from './paper.js';
import { BACK, FRONT, LANE, SHOP_W, SHOP_H, SLOTS } from './layout.js';

const COUNTER_TOP = 0.98; // every counter is about this high

export function placeShop(mall, slot, def) {
  const { x, y } = SLOTS[slot];
  const group = new THREE.Group();
  group.position.set(x, y, 0);
  mall.add(group);
  paper(group, SHOP_W, SHOP_H, 0, 0, BACK, def.wall, { solid: true });
  paperFloor(group, SHOP_W, FRONT - BACK, 0, 0.003, (FRONT + BACK) / 2, def.floor);

  // the striped awning, and the round picture sign hanging in front of it
  const [a, b] = def.awning;
  paper(group, SHOP_W - 0.2, 0.44, 0, SHOP_H - 0.44, FRONT - 0.12, (g, w, h) => {
    const n = 11, s = w / n;
    for (let i = 0; i < n; i++) { box(g, i % 2 ? b : a, i * s, 0, s + 0.5, h - 20); dot(g, i % 2 ? b : a, (i + 0.5) * s, h - 20, s / 2, 19); }
    box(g, 'rgba(60,40,90,.12)', 0, 0, w, 8);
  }, { sharp: 160 });
  paper(group, 1.05, 1.05, -1.45, SHOP_H - 0.86, FRONT + 0.06, (g) => {
    dot(g, '#4a3f6b', 52.5, 52.5, 51); dot(g, '#ffffff', 52.5, 52.5, 46); dot(g, a, 52.5, 52.5, 41); dot(g, '#fffaf0', 52.5, 52.5, 37);
    g.translate(52.5, 52.5); g.scale(0.42, 0.42);
    def.sign(g);
  });

  // where a tap means the shopkeeper: the part of them you see over the counter
  const person = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 1.0), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  def.build({
    group,
    counter(draw, w, h, dx = 0.85) { return paper(group, w, h, dx, 0, -0.35, draw); },
    keeper(look, dx = 0.95) {
      const { root, update } = buildPerson(look);
      root.position.set(dx, 0, -0.8);
      group.add(root);
      person.position.set(dx, COUNTER_TOP + 0.5, -0.3);
      group.add(person);
      onTick((dt, elapsed) => { if (mall.parent) update(dt, elapsed, false); });
      return root;
    },
    station({ dx = -0.75, bubbleX = 0.95, bubble, badgeY = 2.2, ...more }) {
      const badge = makeBadge(bubble);
      badge.position.set(bubbleX, badgeY, 0.2);
      group.add(badge);
      registerStation({
        id: `mall-${def.id}`,
        spot: new THREE.Vector3(x + dx, y, LANE),
        face: Math.PI / 2, // towards the counter
        frameH: 2.2, targetY: 0.95,
        targets: [person],
        badge, badgeY, phase: slot * 1.3,
        ...more,
      });
    },
  });
}

/**
 * A shop's panel: a grid of big pictures, no words. items(): [{ id, name, color, svg, price? }], a price locks
 * an item behind coins (customize/shop.js) under the key `list`:id. onPick(item) runs when she takes one.
 * tryOn(item): optional, runs on the first tap on a locked one. empty: optional picture (svg) for when nothing is left.
 */
export function shopPanel(id, { title, items, list = id, onPick, tryOn, empty = '', isWorn = () => false }) {
  const render = () => {
    const scrolled = ui.grid.scrollTop; // stay where she was in the list
    ui.tabs.innerHTML = '';
    ui.grid.innerHTML = '';
    const all = items();
    if (!all.length) ui.grid.innerHTML = `<div class="soldout">${empty}</div>`;
    all.forEach((item) => {
      const b = document.createElement('button');
      b.className = 'item' + (isWorn(item) ? ' selected' : '');
      b.dataset.item = item.id;
      b.setAttribute('aria-label', item.name);
      b.style.setProperty('--c', item.color);
      b.innerHTML = `<div class="art">${item.svg}</div><div class="tick">✓</div>`;
      shopButton(b, item.list || list, item, () => onPick(item), render, tryOn && (() => tryOn(item)));
      ui.grid.appendChild(b);
    });
    ui.grid.scrollTop = scrolled;
  };
  registerPanel(id, { title, className: id, onOpen() { cancelAsking(); ui.grid.innerHTML = ''; }, render });
  return render;
}
