// The ballet studio's walls and floor: soft pink walls with white panelling, a honey wooden floor and tall arched windows.
import * as THREE from 'three';
import { mat, mesh, rbox, canvasTex } from '../../core/helpers.js';

export const ROOM = 3; // half-size
export const WALL_H = 3.1;

export function buildShell(room) {
  const floorTex = canvasTex([512, 512], (g, w, h) => {
    const n = 8, s = h / n, cols = ['#e9bd87', '#e4b47b', '#edc592', '#e0ae74'];
    for (let y = 0; y < n; y++) {
      g.fillStyle = cols[(y * 3) % 4]; g.fillRect(0, y * s, w, s);
      const cut = (y * 197) % w;
      g.fillStyle = cols[(y * 3 + 1) % 4]; g.fillRect(cut, y * s, w * 0.45, s);
      g.strokeStyle = 'rgba(150,95,50,0.12)'; g.lineWidth = 1.5;
      for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(0, y * s + i * s / 4); g.bezierCurveTo(w * 0.3, y * s + i * s / 4 + 5, w * 0.6, y * s + i * s / 4 - 5, w, y * s + i * s / 4); g.stroke(); }
      g.strokeStyle = 'rgba(140,85,45,0.45)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, y * s); g.lineTo(w, y * s); g.moveTo(cut, y * s); g.lineTo(cut, y * s + s); g.stroke();
    }
  }, [2.5, 2.5]);
  const floor = mesh(new THREE.BoxGeometry(ROOM * 2, 0.2, ROOM * 2), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.45 }));
  floor.position.y = -0.1; floor.castShadow = false;
  room.add(floor);

  const buildWall = (len) => {
    const g = new THREE.Group();
    const upper = mesh(new THREE.BoxGeometry(len, WALL_H - 0.8, 0.16), mat('#ffd9e6', { roughness: 0.9 })); upper.position.y = 0.8 + (WALL_H - 0.8) / 2;
    const lower = mesh(new THREE.BoxGeometry(len, 0.8, 0.16), mat('#fff6f9', { roughness: 0.85 })); lower.position.y = 0.4;
    const rail = rbox(len, 0.07, 0.24, 0.03, '#ffffff'); rail.position.y = 0.82;
    const base = rbox(len, 0.14, 0.22, 0.03, '#ffffff'); base.position.y = 0.07;
    const cap = rbox(len + 0.02, 0.1, 0.24, 0.04, '#f3a6c4'); cap.position.y = WALL_H;
    [upper, lower, rail, base, cap].forEach((m) => { m.castShadow = false; g.add(m); });
    return g;
  };
  const back = buildWall(ROOM * 2 + 0.16); back.position.set(0, 0, -ROOM - 0.08);
  const left = buildWall(ROOM * 2 + 0.16); left.rotation.y = Math.PI / 2; left.position.set(-ROOM - 0.08, 0, 0);
  const trimF = mesh(new THREE.BoxGeometry(ROOM * 2 + 0.32, 0.22, 0.12), '#cfa47c'); trimF.position.set(-0.08, -0.11, ROOM + 0.06);
  const trimR = mesh(new THREE.BoxGeometry(0.12, 0.22, ROOM * 2 + 0.2), '#cfa47c'); trimR.position.set(ROOM + 0.06, -0.11, -0.04);
  room.add(back, left, trimF, trimR);

  // two tall arched windows with pink curtains
  const W = 0.95, H = 1.5, R = W / 2;
  const arch = (w, h) => { const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI); s.closePath(); return s; };
  const sky = canvasTex([128, 200], (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#9fd6ff'); grd.addColorStop(1, '#fbe9f4');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.95)';
    [[30, 70, 13], [46, 63, 17], [64, 71, 12], [88, 40, 8], [98, 36, 11]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
    g.fillStyle = '#a5dd92'; g.beginPath(); g.ellipse(30, h, 80, 38, 0, 0, 7); g.fill();
    g.fillStyle = '#8fd07d'; g.beginPath(); g.ellipse(110, h, 60, 28, 0, 0, 7); g.fill();
  });
  const glass = new THREE.ShapeGeometry(arch(W, H), 20), uv = glass.attributes.uv, p = glass.attributes.position;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / H);
  const ring = arch(W + 0.18, H + 0.17); ring.holes.push(arch(W, H));
  const frame = new THREE.ExtrudeGeometry(ring, { depth: 0.08, bevelEnabled: false, curveSegments: 20 });
  [-1.85, 0.05].forEach((x) => {
    const win = new THREE.Group();
    const pane = new THREE.Mesh(glass, new THREE.MeshBasicMaterial({ map: sky, toneMapped: false })); pane.position.z = 0.01;
    const bar = rbox(0.045, H, 0.05, 0.015, '#ffffff'); bar.position.set(0, H / 2, 0.03);
    const cross = rbox(W, 0.045, 0.05, 0.015, '#ffffff'); cross.position.set(0, H - R, 0.03);
    const sill = rbox(W + 0.34, 0.08, 0.2, 0.03, '#ffffff'); sill.position.set(0, -0.03, 0.08);
    win.add(pane, mesh(frame, '#ffffff'), bar, cross, sill);
    [-1, 1].forEach((s) => { // curtains, tied back halfway
      const c = new THREE.PlaneGeometry(1, H + 0.25, 24, 24), q = c.attributes.position;
      for (let i = 0; i < q.count; i++) {
        const u = q.getX(i) + 0.5, v = (q.getY(i) + (H + 0.25) / 2) / (H + 0.25); // u 0 at the outside, v 1 at the top
        const wide = 0.15 + 0.23 * Math.min(1, Math.abs(v - 0.38) * 1.75);
        q.setXYZ(i, s * (0.66 - u * wide), v * (H + 0.25) - 0.06, 0.13 + Math.sin(u * 26) * 0.022);
      }
      c.computeVertexNormals();
      win.add(mesh(c, mat('#ff9fc4', { side: THREE.DoubleSide, roughness: 0.9 })));
      const tie = rbox(0.18, 0.055, 0.1, 0.02, '#ffd23f'); tie.position.set(s * 0.585, 0.62, 0.13); win.add(tie);
    });
    const rod = mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 12), mat('#f2c14e', { metalness: 0.3, roughness: 0.4 })); rod.rotation.z = Math.PI / 2; rod.position.set(0, H + 0.19, 0.13); win.add(rod);
    [-1, 1].forEach((s) => { const k = mesh(new THREE.SphereGeometry(0.045, 14, 10), mat('#f2c14e', { metalness: 0.3, roughness: 0.4 })); k.position.set(s * 0.76, H + 0.19, 0.13); win.add(k); });
    win.position.set(x, 1.05, -ROOM + 0.005);
    room.add(win);
  });
}
