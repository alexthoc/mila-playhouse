// The entry hall's walls, tiled floor and the windows beside the front door.
// The hall is a long corridor: the front door is in the middle of the back wall, two doors on
// the left wall and two on the right. The right wall is drawn "cut away" (only its top beam and
// skirting) like the open sides of the other rooms, so the camera can see in.
import * as THREE from 'three';
import { mat, mesh, rbox, canvasTex } from '../../core/helpers.js';

export const ROOM = 3;     // half-length (z), and the walking grid's half-size
export const HALF_W = 1.6; // half-width of the corridor (x)
export const WALL_H = 3.1;

export function buildShell(room) {
  // cream and blush checker tiles
  const floorTex = canvasTex([256, 256], (g, w, h) => {
    const n = 4, s = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      g.fillStyle = (x + y) % 2 ? '#ffd9e3' : '#fff6ea';
      g.fillRect(x * s, y * s, s, s);
    }
    g.strokeStyle = 'rgba(200,160,150,0.35)'; g.lineWidth = 2;
    for (let i = 0; i <= n; i++) {
      g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke();
      g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke();
    }
  }, [HALF_W * 2 / 1.2, ROOM * 2 / 1.2]);
  const floor = mesh(new THREE.BoxGeometry(HALF_W * 2, 0.2, ROOM * 2), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.5 }));
  floor.position.y = -0.1;
  floor.castShadow = false;
  room.add(floor);

  // buttery stripes with tiny flowers, sky-blue panelling below
  const wallpaper = canvasTex([256, 256], (g, w, h) => {
    g.fillStyle = '#fff3c9';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffeaa8';
    for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 26, h);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const cx = x * 64 + 45, cy = y * 64 + (x % 2 ? 16 : 48);
      g.fillStyle = 'rgba(255,150,180,0.6)';
      for (let p = 0; p < 5; p++) { const a = (p / 5) * Math.PI * 2; g.beginPath(); g.arc(cx + Math.cos(a) * 4, cy + Math.sin(a) * 4, 3, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(cx, cy, 2.2, 0, Math.PI * 2); g.fill();
    }
  }, [4, 3]);
  const wainscot = canvasTex([128, 64], (g, w, h) => {
    g.fillStyle = '#cfe8ff';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#bfdfff';
    for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 16, h);
  }, [12, 1]);

  function buildWall(len) {
    const g = new THREE.Group();
    const upper = mesh(new THREE.BoxGeometry(len, WALL_H - 1.05, 0.16), new THREE.MeshStandardMaterial({ map: wallpaper, roughness: 0.9 }));
    upper.position.y = 1.05 + (WALL_H - 1.05) / 2;
    const lower = mesh(new THREE.BoxGeometry(len, 1.05, 0.16), new THREE.MeshStandardMaterial({ map: wainscot, roughness: 0.85 }));
    lower.position.y = 0.525;
    const rail = rbox(len, 0.07, 0.24, 0.03, '#ffffff'); rail.position.y = 1.07;
    const base = rbox(len, 0.14, 0.22, 0.03, '#ffffff'); base.position.y = 0.07;
    const cap = rbox(len + 0.02, 0.1, 0.24, 0.04, '#ffb3c7'); cap.position.y = WALL_H;
    [upper, lower, rail, base, cap].forEach((m) => { m.castShadow = false; g.add(m); });
    return g;
  }
  const backWall = buildWall(HALF_W * 2 + 0.16);
  backWall.position.set(0, 0, -ROOM - 0.08);
  room.add(backWall);
  const leftWall = buildWall(ROOM * 2 + 0.16);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-HALF_W - 0.08, 0, 0);
  room.add(leftWall);

  // the right wall, cut away: skirting along the floor and a beam along the top, joined at the ends
  const rightBase = rbox(0.16, 0.14, ROOM * 2 + 0.16, 0.03, '#ffffff');
  rightBase.position.set(HALF_W + 0.08, 0.07, 0);
  const rightBeam = rbox(0.24, 0.1, ROOM * 2 + 0.18, 0.04, '#ffb3c7');
  rightBeam.position.set(HALF_W + 0.08, WALL_H, 0);
  const post = rbox(0.16, WALL_H, 0.16, 0.03, '#ffffff');
  post.position.set(HALF_W + 0.08, WALL_H / 2, -ROOM - 0.08);
  [rightBase, rightBeam, post].forEach((m) => { m.castShadow = false; room.add(m); });

  // floor edge trims (front and right) for the diorama look
  const trimMat = mat('#cfa47c');
  const trimF = mesh(new THREE.BoxGeometry(HALF_W * 2 + 0.32, 0.22, 0.12), trimMat);
  trimF.position.set(0, -0.11, ROOM + 0.06);
  const trimR = mesh(new THREE.BoxGeometry(0.12, 0.22, ROOM * 2 + 0.2), trimMat);
  trimR.position.set(HALF_W + 0.22, -0.11, -0.04);
  room.add(trimF, trimR);

  // two tall narrow windows either side of the front door
  const skyTex = canvasTex([64, 192], (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#8fd0ff'); grd.addColorStop(1, '#e6f6ff');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.95)';
    [[18, 40, 10], [32, 36, 13], [46, 42, 9]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); });
    g.fillStyle = '#7ccf70';
    g.beginPath(); g.ellipse(32, h + 20, 60, 46, 0, 0, Math.PI * 2); g.fill();
  });
  const glassMat = new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false });
  [-1.05, 1.05].forEach((x) => {
    const win = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 1.3), glassMat);
    glass.position.z = 0.005;
    const fT = rbox(0.48, 0.08, 0.1, 0.03, '#ffffff'); fT.position.set(0, 0.68, 0.04);
    const fB = rbox(0.54, 0.1, 0.18, 0.03, '#ffffff'); fB.position.set(0, -0.68, 0.07);
    const fL = rbox(0.08, 1.42, 0.1, 0.03, '#ffffff'); fL.position.set(-0.21, 0, 0.04);
    const fR = fL.clone(); fR.position.x = 0.21;
    const bar = rbox(0.36, 0.04, 0.06, 0.015, '#ffffff'); bar.position.set(0, 0.1, 0.03);
    win.add(glass, fT, fB, fL, fR, bar);
    win.position.set(x, 1.45, -ROOM + 0.01);
    room.add(win);
  });
}
