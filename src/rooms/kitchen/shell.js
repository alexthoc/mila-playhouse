// The kitchen's walls, tiled floor, window and the little shelf of jars.
import * as THREE from 'three';
import { mat, mesh, rbox, canvasTex } from '../../core/helpers.js';

export const ROOM = 3; // half-size
const WALL_H = 3.1;

export function buildShell(room) {
  // cream and mint checked tiles
  const floorTex = canvasTex([256, 256], (g, w) => {
    const n = 4, s = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      g.fillStyle = (x + y) % 2 ? '#bfe9d6' : '#fff7e8';
      g.fillRect(x * s, y * s, s, s);
    }
    g.strokeStyle = 'rgba(150,170,160,0.35)'; g.lineWidth = 2;
    for (let i = 0; i <= n; i++) {
      g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, w); g.stroke();
      g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke();
    }
  }, [3, 3]);
  const floor = mesh(new THREE.BoxGeometry(ROOM * 2, 0.2, ROOM * 2), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.5 }));
  floor.position.y = -0.1;
  floor.castShadow = false;
  room.add(floor);

  // sunny yellow wallpaper with little cherries, white tiles below
  const wallpaper = canvasTex([256, 256], (g, w, h) => {
    g.fillStyle = '#fff3c4';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const ox = (x * 64 + (y % 2 ? 32 : 0) + 20) % w, oy = y * 64 + 30;
      g.strokeStyle = 'rgba(110,170,90,0.7)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(ox - 5, oy + 6); g.quadraticCurveTo(ox, oy - 10, ox + 4, oy - 12); g.lineTo(ox + 7, oy + 8); g.stroke();
      g.fillStyle = 'rgba(255,110,130,0.75)';
      g.beginPath(); g.arc(ox - 5, oy + 9, 5, 0, Math.PI * 2); g.arc(ox + 7, oy + 11, 5, 0, Math.PI * 2); g.fill();
    }
  }, [6, 3]);
  const tiles = canvasTex([128, 64], (g, w, h) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d7ece4'; g.lineWidth = 3;
    for (let x = 0; x <= w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  }, [12, 1]);

  function buildWall(len) {
    const g = new THREE.Group();
    const upper = mesh(new THREE.BoxGeometry(len, WALL_H - 1.05, 0.16), new THREE.MeshStandardMaterial({ map: wallpaper, roughness: 0.9 }));
    upper.position.y = 1.05 + (WALL_H - 1.05) / 2;
    const lower = mesh(new THREE.BoxGeometry(len, 1.05, 0.16), new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.4 }));
    lower.position.y = 0.525;
    const rail = rbox(len, 0.07, 0.24, 0.03, '#ffffff'); rail.position.y = 1.07;
    const base = rbox(len, 0.14, 0.22, 0.03, '#a8e2c4'); base.position.y = 0.07;
    const cap = rbox(len + 0.02, 0.1, 0.24, 0.04, '#ffb3c6'); cap.position.y = WALL_H;
    [upper, lower, rail, base, cap].forEach((m) => { m.castShadow = false; g.add(m); });
    return g;
  }
  const backWall = buildWall(ROOM * 2 + 0.16);
  backWall.position.set(0, 0, -ROOM - 0.08);
  room.add(backWall);
  const leftWall = buildWall(ROOM * 2 + 0.16);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-ROOM - 0.08, 0, 0);
  room.add(leftWall);
  const trimMat = mat('#cfa47c');
  const trimF = mesh(new THREE.BoxGeometry(ROOM * 2 + 0.32, 0.22, 0.12), trimMat);
  trimF.position.set(-0.08, -0.11, ROOM + 0.06);
  const trimR = mesh(new THREE.BoxGeometry(0.12, 0.22, ROOM * 2 + 0.2), trimMat);
  trimR.position.set(ROOM + 0.06, -0.11, -0.04);
  room.add(trimF, trimR);

  // window over the sink, with a gingham half-curtain
  const win = new THREE.Group();
  const skyTex = canvasTex([128, 128], (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#8fd0ff'); grd.addColorStop(1, '#e6f6ff');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffe36e'; g.beginPath(); g.arc(98, 30, 14, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.95)';
    [[24, 40, 11], [38, 35, 14], [52, 41, 10]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); });
    g.fillStyle = '#7ccf70';
    g.beginPath(); g.ellipse(64, 140, 90, 40, 0, 0, Math.PI * 2); g.fill();
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.95), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false }));
  glass.position.z = 0.005;
  win.add(glass);
  const fw = '#ffffff';
  const fT = rbox(1.36, 0.1, 0.12, 0.04, fw); fT.position.set(0, 0.52, 0.04);
  const fB = rbox(1.44, 0.1, 0.18, 0.04, fw); fB.position.set(0, -0.52, 0.06);
  const fL = rbox(0.1, 1.1, 0.12, 0.04, fw); fL.position.set(-0.64, 0, 0.04);
  const fR = fL.clone(); fR.position.x = 0.64;
  const mV = rbox(0.05, 1.0, 0.08, 0.02, fw); mV.position.z = 0.03;
  win.add(fT, fB, fL, fR, mV);
  const gingham = canvasTex([64, 64], (g, w) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, w);
    g.fillStyle = 'rgba(255,120,160,0.45)';
    for (let i = 0; i < w; i += 16) { g.fillRect(i, 0, 8, w); g.fillRect(0, i, w, 8); }
  }, [3, 1]);
  const cGeo = new THREE.PlaneGeometry(1.3, 0.34, 20, 1);
  const cp = cGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) cp.setZ(i, Math.sin(cp.getX(i) * 24) * 0.025);
  cGeo.computeVertexNormals();
  const curtain = mesh(cGeo, new THREE.MeshStandardMaterial({ map: gingham, side: THREE.DoubleSide, roughness: 0.9 }));
  curtain.position.set(0, 0.32, 0.1);
  win.add(curtain);
  win.position.set(0.0, 1.95, -ROOM + 0.01);
  room.add(win);
}
