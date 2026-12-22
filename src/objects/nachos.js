// Nachos: a treat that costs a coin. Sold at the mall's pizza place (mall/shops/food/); once bought they are gone
// from there and in the fridge at home (objects/fridge.js).
import * as THREE from 'three';
import { mesh } from '../core/helpers.js';

export const NACHOS = {
  list: 'fridge', // saved as bought under 'fridge:nachos': never change it, or she loses them
  id: 'nachos', name: 'Nachos', color: '#ffb347', price: 1,
  svg: `<svg viewBox="0 0 100 100"><ellipse cx="50" cy="64" rx="44" ry="26" fill="#ffffff" stroke="#e6dcf5" stroke-width="3"/>
    <g stroke="#e0a020" stroke-width="2" stroke-linejoin="round"><path d="M18 64 L34 30 L46 62 Z" fill="#ffd23f"/><path d="M40 66 L58 24 L72 62 Z" fill="#ffc531"/>
    <path d="M62 68 L84 40 L88 70 Z" fill="#ffd23f"/><path d="M28 72 L46 46 L60 74 Z" fill="#ffc531"/><path d="M52 76 L70 54 L78 78 Z" fill="#ffd23f"/></g>
    <path d="M30 52 Q40 58 50 50 Q60 44 68 52 Q74 58 80 54" stroke="#ff9f1c" stroke-width="7" fill="none" stroke-linecap="round"/>
    <circle cx="38" cy="60" r="4" fill="#ff4d4d"/><circle cx="62" cy="58" r="4" fill="#ff4d4d"/><circle cx="52" cy="68" r="3.5" fill="#7ccf70"/><circle cx="72" cy="66" r="3.5" fill="#7ccf70"/></svg>`,
};

/** The little 3D bite for her hand. */
export function nachosModel() {
  const g = new THREE.Group();
  // a little pile of corn chips with melted cheese and salsa dots
  const chip = new THREE.Shape(); chip.moveTo(-0.035, -0.025); chip.lineTo(0.035, -0.025); chip.lineTo(0, 0.04); chip.closePath();
  const chipGeo = new THREE.ExtrudeGeometry(chip, { depth: 0.006, bevelEnabled: false });
  [[0, 0, 0, 0], [-0.03, -0.01, 0.01, 0.6], [0.03, -0.012, -0.01, -0.5], [0.0, 0.02, 0.012, 2.6], [-0.015, -0.03, -0.012, 3.6]].forEach(([x, y, z, r], i) => {
    const c = mesh(chipGeo, i % 2 ? '#ffc531' : '#ffd23f'); c.position.set(x, y, z); c.rotation.z = r; g.add(c);
  });
  const cheese = mesh(new THREE.SphereGeometry(0.03, 10, 8), '#ff9f1c'); cheese.scale.set(1.4, 0.6, 0.5); cheese.position.set(0, 0.005, 0.012);
  g.add(cheese);
  [[-0.02, 0.01, '#ff4d4d'], [0.022, -0.004, '#ff4d4d'], [0.004, -0.02, '#7ccf70']].forEach(([x, y, c]) => {
    const d = mesh(new THREE.SphereGeometry(0.008, 8, 6), c); d.position.set(x, y, 0.02); g.add(d);
  });
  return g;
}
