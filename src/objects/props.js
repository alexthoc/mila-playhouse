// Shared pieces for things she can use: the floating "tap me" bubble and the glow ring on the floor.
import * as THREE from 'three';
import { canvasTex } from '../core/helpers.js';

const glowTex = canvasTex([128, 128], (g, w) => {
  const grd = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  grd.addColorStop(0, 'rgba(255,210,240,0.9)');
  grd.addColorStop(0.6, 'rgba(255,150,210,0.35)');
  grd.addColorStop(1, 'rgba(255,150,210,0)');
  g.fillStyle = grd; g.fillRect(0, 0, w, w);
});
// floating "tap me" bubbles above things you can use
export function makeBadge(drawIcon) {
  const tex = canvasTex([256, 256], (g, w) => {
    g.fillStyle = 'rgba(255,255,255,0.97)';
    g.beginPath(); g.arc(w / 2, w / 2 - 10, 100, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(w / 2 - 30, w / 2 + 80); g.lineTo(w / 2, w / 2 + 120); g.lineTo(w / 2 + 30, w / 2 + 80); g.fill();
    g.strokeStyle = '#ff74a6'; g.lineWidth = 12;
    g.beginPath(); g.arc(w / 2, w / 2 - 10, 92, 0, Math.PI * 2); g.stroke();
    g.translate(w / 2, w / 2 - 10);
    drawIcon(g);
  });
  const b = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  b.scale.set(0.75, 0.75, 1);
  b.renderOrder = 10;
  return b;
}
export function makeGlow(parent, x, z) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.02, z);
  parent.add(m);
  return m;
}
