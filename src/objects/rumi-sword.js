// The Rumi Sword: sparkly pink with a golden handle. Sold at the mall's toy shop (mall/shops/toys/); once bought
// it is gone from there and lives in the toy box at home (objects/toy-box.js). She carries it (objects/carry.js).
import * as THREE from 'three';
import { mat, mesh, canvasTex } from '../core/helpers.js';
import { onTick } from '../core/loop.js';

export const RUMI_SWORD = {
  list: 'toys', // saved as bought under 'toys:rumi-sword': never change it, or she loses it
  id: 'rumi-sword', name: 'Rumi Sword', color: '#ff74a6', price: 3,
  svg: `<svg viewBox="0 0 100 100"><g transform="rotate(42 50 50)"><path d="M42 62 L43 10 Q44 0 50 -8 Q56 0 57 10 L58 62 Z" fill="#ff7fb6"/><path d="M50 -8 Q56 0 57 10 L58 62 H50 Z" fill="#ff4f98"/><path d="M47 58 V12" stroke="#ffd6ea" stroke-width="3" stroke-linecap="round"/>
    <path d="M28 60 Q50 70 72 60 Q76 66 70 70 Q50 77 30 70 Q24 66 28 60Z" fill="#ffc21f"/><rect x="45" y="70" width="10" height="26" rx="4" fill="#f0a91c"/><path d="M45 78 L55 74 M45 86 L55 82 M45 94 L55 90" stroke="#ffe48a" stroke-width="2.5"/><circle cx="50" cy="101" r="7" fill="#ffc21f"/><circle cx="50" cy="66" r="5.5" fill="#b07ae0"/><circle cx="48.5" cy="64.5" r="1.8" fill="#fff"/></g>
    <g fill="#fff" stroke="#ffb3d1" stroke-width="1.5"><path d="M84 40 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z"/><path d="M46 12 l2.5 6.5 6.5 2.5 -6.5 2.5 -2.5 6.5 -2.5 -6.5 -6.5 -2.5 6.5 -2.5z"/></g></svg>`,
};

const BLADE = 0.5;
const glitterTex = canvasTex([64, 256], (g, w, h) => {
  g.fillStyle = '#ff6fb0'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = ['#ffffff', '#ffd6ea', '#ff3f92', '#ffc2f0'][i % 4];
    g.beginPath(); g.arc((i * i * 7.31) % w, (i * 97.7) % h, 0.8 + (i % 3) * 0.6, 0, Math.PI * 2); g.fill();
  }
});
glitterTex.wrapS = glitterTex.wrapT = THREE.RepeatWrapping;
glitterTex.repeat.set(8, 2); // the blade's picture is laid out in world units
const twinkleTex = canvasTex([64, 64], (g) => { // a four-pointed sparkle
  g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(32, 1);
  [[63, 32], [32, 63], [1, 32], [32, 1]].forEach(([x, y]) => g.quadraticCurveTo(32, 32, x, y));
  g.fill();
});

/** The sword in 3D: her hand goes at 0,0,0 and the blade points up (+y). */
export function rumiSwordModel() {
  const g = new THREE.Group();
  const add = (geo, material, y, z = 0) => { const m = mesh(geo, material); m.position.set(0, y, z); g.add(m); return m; };
  const gold = mat('#ffc21f', { roughness: 0.3, metalness: 0.35, emissive: '#c47a00', emissiveIntensity: 0.25 });
  const blade = new THREE.Shape();
  blade.moveTo(-0.032, 0); blade.lineTo(-0.028, BLADE - 0.09); blade.quadraticCurveTo(-0.022, BLADE - 0.03, 0, BLADE);
  blade.quadraticCurveTo(0.022, BLADE - 0.03, 0.028, BLADE - 0.09); blade.lineTo(0.032, 0); blade.closePath();
  const bladeMat = new THREE.MeshStandardMaterial({ map: glitterTex, roughness: 0.25, metalness: 0.1, emissive: '#ff4f98', emissiveIntensity: 0.3 });
  add(new THREE.ExtrudeGeometry(blade, { depth: 0.008, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }), bladeMat, 0.085, -0.004);
  // golden handle: guard with a purple gem, grip and a round end
  add(new THREE.CapsuleGeometry(0.02, 0.15, 6, 12), gold, 0.08).rotation.z = Math.PI / 2;
  [-1, 1].forEach((s) => { add(new THREE.SphereGeometry(0.027, 12, 10), gold, 0.09).position.x = s * 0.09; });
  add(new THREE.CylinderGeometry(0.017, 0.017, 0.17, 12), gold, -0.01);
  add(new THREE.SphereGeometry(0.03, 14, 10), gold, -0.105);
  [-1, 1].forEach((s) => add(new THREE.SphereGeometry(0.018, 12, 10), mat('#b07ae0', { roughness: 0.15, emissive: '#7a3fd0', emissiveIntensity: 0.4 }), 0.08, s * 0.016));
  // twinkles that come and go along the blade
  g.userData.twinkles = [[0.012, 0.2], [-0.014, 0.33], [0.01, 0.45], [0, 0.57]].map(([x, y]) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: twinkleTex, transparent: true, depthWrite: false }));
    s.position.set(x, y, 0.02);
    s.scale.setScalar(0.001);
    s.raycast = () => {}; // never in the way of a tap
    g.add(s);
    return s;
  });
  swords.push(g);
  return g;
}
const swords = [];
onTick((dt, elapsed) => {
  swords.forEach((g) => g.userData.twinkles.forEach((s, i) => {
    s.scale.setScalar(0.001 + Math.max(0, Math.sin(elapsed * 2.6 + i * 1.7)) ** 3 * 0.13);
    s.material.rotation = elapsed * 0.6 + i;
  }));
});
