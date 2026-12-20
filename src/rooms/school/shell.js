// The classroom's walls, floor and windows: sunny yellow walls with sky-blue panelling,
// a light speckled floor, and two big windows on the back wall looking out at the playground.
import * as THREE from 'three';
import { mat, mesh, rbox, canvasTex } from '../../core/helpers.js';

export const ROOM = 3; // half-size
export const WALL_H = 3.1;

export function buildShell(room) {
  // speckled vinyl tiles
  const floorTex = canvasTex([256, 256], (g, w, h) => {
    const n = 4, s = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      g.fillStyle = (x + y) % 2 ? '#e9f1f7' : '#f6f2e8';
      g.fillRect(x * s, y * s, s, s);
    }
    for (let i = 0; i < 260; i++) {
      g.fillStyle = ['rgba(120,150,190,0.25)', 'rgba(200,160,120,0.25)', 'rgba(255,140,170,0.2)'][i % 3];
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    g.strokeStyle = 'rgba(150,160,180,0.35)'; g.lineWidth = 2;
    for (let i = 0; i <= n; i++) {
      g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke();
      g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke();
    }
  }, [ROOM * 2 / 1.6, ROOM * 2 / 1.6]);
  const floor = mesh(new THREE.BoxGeometry(ROOM * 2, 0.2, ROOM * 2), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.5 }));
  floor.position.y = -0.1;
  floor.castShadow = false;
  room.add(floor);

  const upperMat = mat('#fff0b8', { roughness: 0.9 });
  const lowerMat = new THREE.MeshStandardMaterial({
    roughness: 0.85,
    map: canvasTex([128, 64], (g, w, h) => {
      g.fillStyle = '#bfe3f7'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#b0d9f2';
      for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 16, h);
    }, [12, 1]),
  });
  function buildWall(len) {
    const g = new THREE.Group();
    const upper = mesh(new THREE.BoxGeometry(len, WALL_H - 1.0, 0.16), upperMat);
    upper.position.y = 1.0 + (WALL_H - 1.0) / 2;
    const lower = mesh(new THREE.BoxGeometry(len, 1.0, 0.16), lowerMat);
    lower.position.y = 0.5;
    const rail = rbox(len, 0.07, 0.24, 0.03, '#ffffff'); rail.position.y = 1.02;
    const base = rbox(len, 0.14, 0.22, 0.03, '#ffffff'); base.position.y = 0.07;
    const cap = rbox(len + 0.02, 0.1, 0.24, 0.04, '#ffb37a'); cap.position.y = WALL_H;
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

  // two windows on the back wall: sky, a tree and the playground's slide outside
  const outside = canvasTex([128, 128], (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#8fd0ff'); grd.addColorStop(1, '#e6f6ff');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.95)';
    [[24, 30, 11], [38, 26, 14], [52, 31, 10]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); });
    g.fillStyle = '#8fdc7a'; g.fillRect(0, 96, w, 32);
    g.fillStyle = '#8a5a3b'; g.fillRect(96, 64, 8, 34);
    g.fillStyle = '#5fbf74'; g.beginPath(); g.arc(100, 58, 20, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ff6b6b'; g.lineWidth = 5; g.beginPath(); g.moveTo(30, 70); g.lineTo(60, 100); g.stroke(); // slide
    g.strokeStyle = '#4c8fd6'; g.lineWidth = 3; g.beginPath(); g.moveTo(24, 70); g.lineTo(24, 100); g.moveTo(34, 70); g.lineTo(34, 100); g.stroke();
  });
  const glassMat = new THREE.MeshBasicMaterial({ map: outside, toneMapped: false });
  [-1.7, 0.1].forEach((x) => {
    const win = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.0), glassMat);
    glass.position.z = 0.005;
    const fT = rbox(1.46, 0.09, 0.12, 0.03, '#ffffff'); fT.position.set(0, 0.54, 0.04);
    const fB = rbox(1.56, 0.1, 0.2, 0.03, '#ffffff'); fB.position.set(0, -0.54, 0.07);
    const fL = rbox(0.09, 1.12, 0.12, 0.03, '#ffffff'); fL.position.set(-0.69, 0, 0.04);
    const fR = fL.clone(); fR.position.x = 0.69;
    const mV = rbox(0.05, 1.0, 0.07, 0.02, '#ffffff'); mV.position.z = 0.03;
    const mH = rbox(1.3, 0.05, 0.07, 0.02, '#ffffff'); mH.position.z = 0.03;
    win.add(glass, fT, fB, fL, fR, mV, mH);
    win.position.set(x, 1.85, -ROOM + 0.01);
    room.add(win);
  });
}
