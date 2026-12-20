// The bathroom's walls, floor, little round window and a garland of bubbles. Everything is light blue.
import * as THREE from 'three';
import { mat, mesh, rbox, canvasTex } from '../../core/helpers.js';

export const ROOM = 3; // half-size
const WALL_H = 3.1;
const TILE_H = 1.25; // shiny tiles up to here, painted wall above

export function buildShell(room) {
  // white and pale blue checked floor tiles
  const floorTex = canvasTex([256, 256], (g, w, h) => {
    const n = 4, s = w / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      g.fillStyle = (i + j) % 2 ? '#b3defc' : '#ffffff';
      g.fillRect(i * s, j * s, s, s);
    }
    g.strokeStyle = 'rgba(150,190,220,0.6)'; g.lineWidth = 2;
    for (let k = 0; k <= n; k++) {
      g.beginPath(); g.moveTo(k * s, 0); g.lineTo(k * s, h); g.stroke();
      g.beginPath(); g.moveTo(0, k * s); g.lineTo(w, k * s); g.stroke();
    }
  }, [3, 3]);
  const floor = mesh(new THREE.BoxGeometry(ROOM * 2, 0.2, ROOM * 2), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.45 }));
  floor.position.y = -0.1;
  floor.castShadow = false;
  room.add(floor);

  // soft sky-blue paint with tiny white bubbles
  const paint = canvasTex([256, 256], (g, w, h) => {
    g.fillStyle = '#a9dcff';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const ox = x * 64 + (y % 2 ? 32 : 0) + 16, oy = y * 64 + 24;
      g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3;
      g.beginPath(); g.arc(ox % w, oy, 9, 0, Math.PI * 2); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.9)';
      g.beginPath(); g.arc((ox % w) - 3, oy - 3, 2.5, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc((ox + 22) % w, oy + 22, 4, 0, Math.PI * 2); g.fill();
    }
  }, [6, 3]);
  // light blue square tiles with white grout
  const tiles = canvasTex([128, 128], (g, w, h) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    const s = w / 2;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      g.fillStyle = (i + j) % 2 ? '#7cc8ff' : '#92d2ff';
      g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.fillRect(i * s + 8, j * s + 8, s * 0.35, 5);
    }
  }, [16, 3]);

  function buildWall(len) {
    const g = new THREE.Group();
    const upper = mesh(new THREE.BoxGeometry(len, WALL_H - TILE_H, 0.16), new THREE.MeshStandardMaterial({ map: paint, roughness: 0.9 }));
    upper.position.y = TILE_H + (WALL_H - TILE_H) / 2;
    const lower = mesh(new THREE.BoxGeometry(len, TILE_H, 0.16), new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.35 }));
    lower.position.y = TILE_H / 2;
    const rail = rbox(len, 0.07, 0.22, 0.03, '#ffffff'); rail.position.y = TILE_H + 0.02;
    const base = rbox(len, 0.12, 0.2, 0.03, '#7cc4f2'); base.position.y = 0.06;
    const cap = rbox(len + 0.02, 0.1, 0.24, 0.04, '#9fd8ff'); cap.position.y = WALL_H;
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
  const trimMat = mat('#e9f6ff');
  const trimF = mesh(new THREE.BoxGeometry(ROOM * 2 + 0.32, 0.22, 0.12), trimMat);
  trimF.position.set(-0.08, -0.11, ROOM + 0.06);
  const trimR = mesh(new THREE.BoxGeometry(0.12, 0.22, ROOM * 2 + 0.2), trimMat);
  trimR.position.set(ROOM + 0.06, -0.11, -0.04);
  room.add(trimF, trimR);

  // round window over the bath, with a sky and a rainbow
  const skyTex = canvasTex([128, 128], (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#7cc4ff'); grd.addColorStop(1, '#e6f6ff');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    ['#ff8fab', '#ffd23f', '#8fdcb0', '#9fd8ff', '#b48be8'].forEach((c, i) => {
      g.strokeStyle = c; g.lineWidth = 7;
      g.beginPath(); g.arc(64, 118, 70 - i * 7, Math.PI, 0); g.stroke();
    });
    g.fillStyle = 'rgba(255,255,255,0.95)';
    [[22, 104, 14], [38, 110, 12], [104, 104, 13], [90, 110, 11]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); });
  });
  const win = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false }));
  glass.position.z = 0.005;
  const ring = mesh(new THREE.TorusGeometry(0.44, 0.06, 10, 40), '#ffffff');
  ring.position.z = 0.03;
  const crossV = rbox(0.04, 0.84, 0.04, 0.015, '#ffffff'); crossV.position.z = 0.02;
  const crossH = rbox(0.84, 0.04, 0.04, 0.015, '#ffffff'); crossH.position.z = 0.02;
  win.add(glass, ring, crossV, crossH);
  win.position.set(0.85, 2.15, -ROOM + 0.01);
  room.add(win);

  // a garland of little bubbles along the top of the back wall
  const bubbleMats = ['#ffffff', '#ffd1e4', '#d6c2ff', '#b8f0ff'].map((c) => mat(c, { roughness: 0.2 }));
  const bubbleGeo = new THREE.SphereGeometry(0.05, 12, 10);
  const pts = [];
  for (let i = 0; i <= 80; i++) { const t = i / 80; pts.push(new THREE.Vector3(-2.8 + t * 5.6, 2.85 - Math.abs(Math.sin(t * Math.PI * 3)) * 0.14, -ROOM + 0.04)); }
  room.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#7cc4f2' })));
  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    const b = new THREE.Mesh(bubbleGeo, bubbleMats[i % bubbleMats.length]);
    b.position.set(-2.8 + t * 5.6, 2.85 - Math.abs(Math.sin(t * Math.PI * 3)) * 0.14 - 0.06, -ROOM + 0.07);
    room.add(b);
  }
}
