// The mall's own look: flat, unlit, like cut-out paper in a picture book. Everything but Mila, the
// shopkeepers and the car is a painted sheet or a plain block in one flat colour.
import * as THREE from 'three';

const flats = new Map();
/** A flat colour that ignores the lights. */
export function flat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!flats.has(key)) flats.set(key, new THREE.MeshBasicMaterial({ color, toneMapped: false, ...opts }));
  return flats.get(key);
}
const noTap = () => {};

/**
 * A painted sheet of w x h units standing up. draw(g, W, H) paints it: 100 pixels to a unit, from the
 * top left corner. x is its middle, y its bottom edge. Taps go through it unless `tap` is set.
 * solid: it's painted all over, nothing shows through.
 */
export function paper(parent, w, h, x, y, z, draw, { sharp = 260, tap = false, solid = false } = {}) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * sharp); c.height = Math.round(h * sharp);
  const g = c.getContext('2d');
  g.scale(c.width / (w * 100), c.height / (h * 100));
  draw(g, w * 100, h * 100);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: !solid, alphaTest: solid ? 0 : 0.03, toneMapped: false }));
  m.position.set(x, y + h / 2, z);
  if (!tap) m.raycast = noTap;
  parent.add(m);
  return m;
}
/** A painted sheet lying down as a floor, from the back wall to the open front. */
export function paperFloor(parent, w, d, x, y, z, draw) {
  const m = paper(parent, w, d, x, 0, z, draw, { sharp: 130, solid: true });
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  return m;
}
/** A flat block. x, z: its middle, y: its bottom. */
export function block(parent, w, h, d, x, y, z, color, { tap = false } = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof color === 'string' ? flat(color) : color);
  m.position.set(x, y + h / 2, z);
  if (!tap) m.raycast = noTap;
  parent.add(m);
  return m;
}

// ---- drawing helpers
/** Filled rounded rectangle (canvas roundRect isn't in older iPad Safari). */
export function box(g, color, x, y, w, h, r = 0) {
  g.fillStyle = color;
  if (!r) { g.fillRect(x, y, w, h); return; }
  r = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
  g.closePath(); g.fill();
}
export function dot(g, color, x, y, rx, ry = rx) {
  g.fillStyle = color;
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill();
}
/** Filled polygon: poly(g, color, x1, y1, x2, y2, ...). */
export function poly(g, color, ...p) {
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) (i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]));
  g.closePath(); g.fill();
}
/** A line through points: line(g, color, width, x1, y1, x2, y2, ...). */
export function line(g, color, width, ...p) {
  g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) (i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]));
  g.stroke();
}
