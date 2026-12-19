// The bedroom's walls, floor, window and fairy lights.
import * as THREE from 'three';
import { mat, mesh, rbox, canvasTex, starPath } from '../../core/helpers.js';
import { onTick } from '../../core/loop.js';

export const ROOM = 3; // half-size
const WALL_H = 3.1;

export function buildShell(room) {
  const floorTex = canvasTex([512, 512], (g, w, h) => {
    const planks = 6;
    const ph = h / planks;
    for (let i = 0; i < planks; i++) {
      const tone = 205 + ((i * 37) % 23) - 10;
      g.fillStyle = `rgb(${tone + 22},${tone - 28},${tone - 85})`;
      g.fillRect(0, i * ph, w, ph);
      for (let k = 0; k < 14; k++) {
        g.strokeStyle = `rgba(150,95,55,${0.06 + Math.random() * 0.06})`;
        g.lineWidth = 1 + Math.random() * 2;
        g.beginPath();
        const yy = i * ph + Math.random() * ph;
        g.moveTo(0, yy);
        g.bezierCurveTo(w * 0.3, yy + 4, w * 0.6, yy - 4, w, yy + 2);
        g.stroke();
      }
      g.fillStyle = 'rgba(120,70,40,0.35)';
      g.fillRect(0, i * ph, w, 3);
      const cut = ((i * 173) % 400) + 50;
      g.fillRect(cut, i * ph, 3, ph);
    }
  }, [2, 2]);
  const floor = mesh(new THREE.BoxGeometry(ROOM * 2, 0.2, ROOM * 2), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.6 }));
  floor.position.y = -0.1;
  floor.castShadow = false;
  room.add(floor);

  const wallpaper = canvasTex([256, 256], (g, w, h) => {
    g.fillStyle = '#e9dcfb';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.8)';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const ox = x * 64 + (y % 2 ? 32 : 0) + 16;
      starPath(g, ox % w, y * 64 + 32, 7);
    }
    g.fillStyle = 'rgba(255,170,210,0.55)';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      g.beginPath();
      g.arc(x * 64 + (y % 2 ? 0 : 32) + 16, y * 64 + 4, 4, 0, Math.PI * 2);
      g.fill();
    }
  }, [6, 3]);
  const wainscot = canvasTex([128, 64], (g, w, h) => {
    g.fillStyle = '#ffd9e6';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffcadd';
    for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 16, h);
  }, [12, 1]);

  function buildWall(len, axis) {
    const g = new THREE.Group();
    const upper = mesh(new THREE.BoxGeometry(len, WALL_H - 1.05, 0.16), new THREE.MeshStandardMaterial({ map: wallpaper, roughness: 0.9 }));
    upper.position.y = 1.05 + (WALL_H - 1.05) / 2;
    const lower = mesh(new THREE.BoxGeometry(len, 1.05, 0.16), new THREE.MeshStandardMaterial({ map: wainscot, roughness: 0.85 }));
    lower.position.y = 0.525;
    const rail = rbox(len, 0.07, 0.24, 0.03, '#ffffff');
    rail.position.y = 1.07;
    const base = rbox(len, 0.14, 0.22, 0.03, '#ffffff');
    base.position.y = 0.07;
    const cap = rbox(len + 0.02, 0.1, 0.24, 0.04, '#d8c4f2');
    cap.position.y = WALL_H;
    [upper, lower, rail, base, cap].forEach((m) => { m.castShadow = false; g.add(m); });
    return g;
  }
  const backWall = buildWall(ROOM * 2 + 0.16, 'x');
  backWall.position.set(0, 0, -ROOM - 0.08);
  room.add(backWall);
  const leftWall = buildWall(ROOM * 2 + 0.16, 'z');
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-ROOM - 0.08, 0, 0);
  room.add(leftWall);
  // floor edge trims (front & right) for a neat diorama look
  const trimMat = mat('#cfa47c');
  const trimF = mesh(new THREE.BoxGeometry(ROOM * 2 + 0.32, 0.22, 0.12), trimMat);
  trimF.position.set(-0.08, -0.11, ROOM + 0.06);
  const trimR = mesh(new THREE.BoxGeometry(0.12, 0.22, ROOM * 2 + 0.2), trimMat);
  trimR.position.set(ROOM + 0.06, -0.11, -0.04);
  room.add(trimF, trimR);

  // Window on the back wall
  const windowGroup = new THREE.Group();
  const skyTex = canvasTex([128, 128], (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#7cc4ff');
    grd.addColorStop(1, '#dff2ff');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.95)';
    [[30, 70, 14], [44, 64, 18], [60, 70, 13], [92, 40, 10], [104, 36, 13], [116, 42, 9]].forEach(([x, y, r]) => {
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    });
    g.fillStyle = '#9fdc8a';
    g.beginPath(); g.ellipse(40, 140, 90, 40, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#7ccf70';
    g.beginPath(); g.ellipse(120, 150, 80, 45, 0, 0, Math.PI * 2); g.fill();
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.15), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false }));
  glass.position.z = 0.005;
  windowGroup.add(glass);
  const fw = '#ffffff';
  const frameT = rbox(1.5, 0.1, 0.12, 0.04, fw); frameT.position.set(0, 0.62, 0.04);
  const frameB = rbox(1.6, 0.12, 0.22, 0.04, fw); frameB.position.set(0, -0.62, 0.08);
  const frameL = rbox(0.1, 1.3, 0.12, 0.04, fw); frameL.position.set(-0.7, 0, 0.04);
  const frameR = frameL.clone(); frameR.position.x = 0.7;
  const mullV = rbox(0.06, 1.2, 0.08, 0.02, fw); mullV.position.z = 0.03;
  const mullH = rbox(1.35, 0.06, 0.08, 0.02, fw); mullH.position.z = 0.03;
  windowGroup.add(frameT, frameB, frameL, frameR, mullV, mullH);
  // curtains
  const curtainMat = mat('#ff9ec4', { side: THREE.DoubleSide });
  function curtain(x) {
    const pts = [];
    const geo = new THREE.PlaneGeometry(0.42, 1.55, 16, 1);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 22) * 0.035);
    geo.computeVertexNormals();
    const m = mesh(geo, curtainMat);
    m.position.set(x, -0.08, 0.16);
    return m;
  }
  windowGroup.add(curtain(-0.86), curtain(0.86));
  const rod = mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.1, 12), '#f3d27a');
  rod.rotation.z = Math.PI / 2; rod.position.set(0, 0.72, 0.18);
  windowGroup.add(rod);
  windowGroup.position.set(-0.85, 1.85, -ROOM + 0.01);
  room.add(windowGroup);

  // Fairy lights along the top of the back wall
  const bulbColors = ['#ffe28a', '#ffb3d9', '#b8f0ff', '#d6c2ff'];
  const fairy = new THREE.Group();
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    const x = -2.85 + t * 5.7;
    const y = 2.72 - Math.abs(Math.sin(t * Math.PI * 4)) * 0.18;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: bulbColors[i % 4], toneMapped: false }));
    b.position.set(x, y, -ROOM + 0.05);
    fairy.add(b);
  }
  const wirePts = [];
  for (let i = 0; i <= 100; i++) {
    const t = i / 100;
    wirePts.push(new THREE.Vector3(-2.85 + t * 5.7, 2.75 - Math.abs(Math.sin(t * Math.PI * 4)) * 0.18, -ROOM + 0.04));
  }
  fairy.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wirePts), new THREE.LineBasicMaterial({ color: '#7d6a8f' })));
  room.add(fairy);

  // twinkling fairy lights
  onTick((dt, elapsed) => {
    fairy.children.forEach((b, i) => { if (b.isMesh) b.scale.setScalar(0.85 + Math.sin(elapsed * 3 + i * 1.7) * 0.25); });
  });
}
