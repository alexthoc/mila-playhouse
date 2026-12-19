// The living room's walls, floor, window and bunting.
import * as THREE from 'three';
import { mat, mesh, rbox, canvasTex } from '../../core/helpers.js';

export const ROOM = 3; // half-size
const WALL_H = 3.1;

export function buildShell(room) {
  const floorTex = canvasTex([512, 512], (g, w, h) => {
    const planks = 8;
    const ph = h / planks;
    for (let i = 0; i < planks; i++) {
      const tone = 214 + ((i * 41) % 19) - 9;
      g.fillStyle = `rgb(${tone + 14},${tone - 20},${tone - 70})`;
      g.fillRect(0, i * ph, w, ph);
      for (let k = 0; k < 10; k++) {
        g.strokeStyle = `rgba(150,100,60,${0.05 + Math.random() * 0.05})`;
        g.lineWidth = 1 + Math.random() * 2;
        g.beginPath();
        const yy = i * ph + Math.random() * ph;
        g.moveTo(0, yy);
        g.bezierCurveTo(w * 0.3, yy + 3, w * 0.6, yy - 3, w, yy + 2);
        g.stroke();
      }
      g.fillStyle = 'rgba(120,75,45,0.3)';
      g.fillRect(0, i * ph, w, 3);
      g.fillRect(((i * 211) % 380) + 60, i * ph, 3, ph);
    }
  }, [2, 2]);
  const floor = mesh(new THREE.BoxGeometry(ROOM * 2, 0.2, ROOM * 2), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.6 }));
  floor.position.y = -0.1;
  floor.castShadow = false;
  room.add(floor);

  // peachy wallpaper with little leaves, mint panelling below
  const wallpaper = canvasTex([256, 256], (g, w, h) => {
    g.fillStyle = '#ffe9d6';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const ox = x * 64 + (y % 2 ? 32 : 0) + 16, oy = y * 64 + 32;
      g.fillStyle = 'rgba(140,205,160,0.55)';
      g.beginPath(); g.ellipse(ox % w - 4, oy, 4, 8, -0.6, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(ox % w + 4, oy, 4, 8, 0.6, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,170,150,0.5)';
      g.beginPath(); g.arc((ox + 32) % w, oy - 30, 3, 0, Math.PI * 2); g.fill();
    }
  }, [6, 3]);
  const wainscot = canvasTex([128, 64], (g, w, h) => {
    g.fillStyle = '#cdeedd';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#bfe6d2';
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
    const cap = rbox(len + 0.02, 0.1, 0.24, 0.04, '#ffc9a8'); cap.position.y = WALL_H;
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

  // big window on the back wall with sunny curtains
  const win = new THREE.Group();
  const skyTex = canvasTex([128, 128], (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#8fd0ff'); grd.addColorStop(1, '#e6f6ff');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.95)';
    [[24, 40, 12], [38, 34, 15], [52, 40, 11], [96, 60, 9], [108, 56, 12]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); });
    g.fillStyle = '#6cbf6a';
    g.beginPath(); g.arc(30, 118, 22, 0, Math.PI * 2); g.arc(52, 112, 18, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#9fdc8a';
    g.beginPath(); g.ellipse(90, 140, 80, 34, 0, 0, Math.PI * 2); g.fill();
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.15), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false }));
  glass.position.z = 0.005;
  win.add(glass);
  const fw = '#ffffff';
  const fT = rbox(1.7, 0.1, 0.12, 0.04, fw); fT.position.set(0, 0.62, 0.04);
  const fB = rbox(1.8, 0.12, 0.22, 0.04, fw); fB.position.set(0, -0.62, 0.08);
  const fL = rbox(0.1, 1.3, 0.12, 0.04, fw); fL.position.set(-0.8, 0, 0.04);
  const fR = fL.clone(); fR.position.x = 0.8;
  const mV = rbox(0.06, 1.2, 0.08, 0.02, fw); mV.position.z = 0.03;
  win.add(fT, fB, fL, fR, mV);
  const curtainMat = mat('#ffd36e', { side: THREE.DoubleSide });
  [-0.97, 0.97].forEach((x) => {
    const geo = new THREE.PlaneGeometry(0.4, 1.55, 16, 1);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 22) * 0.035);
    geo.computeVertexNormals();
    const c = mesh(geo, curtainMat);
    c.position.set(x, -0.08, 0.16);
    win.add(c);
  });
  const rod = mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.3, 12), '#c98f5d');
  rod.rotation.z = Math.PI / 2; rod.position.set(0, 0.72, 0.18);
  win.add(rod);
  win.position.set(-0.5, 1.85, -ROOM + 0.01);
  room.add(win);

  // bunting along the top of the back wall
  const flagCols = ['#ff9ec4', '#ffd23f', '#9fd8ff', '#b48be8', '#8fdcb0'];
  const flagGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.09, 0, 0), new THREE.Vector3(0.09, 0, 0), new THREE.Vector3(0, -0.2, 0)]);
  flagGeo.computeVertexNormals();
  for (let i = 0; i < 22; i++) {
    const t = i / 21;
    const x = -2.8 + t * 5.6;
    const y = 2.8 - Math.abs(Math.sin(t * Math.PI * 3)) * 0.16;
    const f = new THREE.Mesh(flagGeo, mat(flagCols[i % flagCols.length], { side: THREE.DoubleSide }));
    f.position.set(x, y, -ROOM + 0.04);
    room.add(f);
  }
  const pts = [];
  for (let i = 0; i <= 80; i++) { const t = i / 80; pts.push(new THREE.Vector3(-2.8 + t * 5.6, 2.8 - Math.abs(Math.sin(t * Math.PI * 3)) * 0.16, -ROOM + 0.035)); }
  room.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#c98f5d' })));
}
