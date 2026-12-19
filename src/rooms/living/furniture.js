// The living room's furniture you can't use (yet): rug, coffee table, TV cabinet, floor lamp, plants, pictures.
// When one of these becomes something she can use, move it to its own file in src/objects/.
import * as THREE from 'three';
import { mat, mesh, rbox, canvasTex, heartPath, starPath } from '../../core/helpers.js';
import { addObstacle } from '../../nav/nav.js';
import { ROOM } from './shell.js';

function plant(room, x, z, scale = 1) {
  const p = new THREE.Group();
  const pot = mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.3, 18), '#e98c6a'); pot.position.y = 0.15;
  p.add(pot);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const leaf = mesh(new THREE.SphereGeometry(0.11, 10, 8), mat('#5fbf74'));
    leaf.scale.set(0.6, 1.9, 0.35);
    leaf.position.set(Math.cos(a) * 0.12, 0.52 + (i % 3) * 0.08, Math.sin(a) * 0.12);
    leaf.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
    p.add(leaf);
  }
  p.position.set(x, 0, z);
  p.scale.setScalar(scale);
  room.add(p);
}

export function buildFurniture(room) {
  // round rug in the middle
  const rugTex = canvasTex([512, 512], (g, w) => {
    const c = w / 2;
    ['#ffcf9e', '#fff6ea', '#a8e2c4', '#fff6ea', '#ffcf9e'].forEach((col, i) => {
      g.fillStyle = col; g.beginPath(); g.arc(c, c, c - i * 48, 0, Math.PI * 2); g.fill();
    });
    g.fillStyle = '#ffb0c8';
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; heartPath(g, c + Math.cos(a) * 150, c + Math.sin(a) * 150 - 14, 30); }
  });
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.25, 64), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 1 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(-0.9, 0.012, 0.25);
  rug.receiveShadow = true;
  room.add(rug);

  // low round coffee table with a fruit bowl
  const table = new THREE.Group();
  const top = mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 32), '#ffffff'); top.position.y = 0.36;
  const stem = mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.33, 14), '#c98f5d'); stem.position.y = 0.17;
  const foot = mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.04, 24), '#c98f5d'); foot.position.y = 0.02;
  const bowl = mesh(new THREE.SphereGeometry(0.13, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#9fd8ff'); bowl.position.y = 0.52; bowl.rotation.x = Math.PI;
  bowl.position.y = 0.39 + 0.13;
  const fruit = [['#ff6b6b', -0.05, 0.02], ['#ffd23f', 0.05, -0.03], ['#ff9f43', 0.0, 0.06]].map(([c, x, z]) => {
    const f = mesh(new THREE.SphereGeometry(0.055, 12, 10), c); f.position.set(x, 0.47, z); return f;
  });
  table.add(top, stem, foot, bowl, ...fruit);
  table.position.set(-1.0, 0, 0.0);
  room.add(table);

  // TV cabinet under the TV (left wall)
  const cab = new THREE.Group();
  const cBody = rbox(0.42, 0.5, 1.7, 0.05, '#ffffff'); cBody.position.y = 0.3;
  [-0.42, 0.42].forEach((z) => {
    const d = rbox(0.03, 0.32, 0.76, 0.03, '#a8e2c4'); d.position.set(0.22, 0.3, z); cab.add(d);
    const k = mesh(new THREE.SphereGeometry(0.03, 10, 8), '#ffd23f'); k.position.set(0.25, 0.3, z + (z < 0 ? 0.28 : -0.28)); cab.add(k);
  });
  [[-0.7], [0.7]].forEach(([z]) => { const l = rbox(0.06, 0.06, 0.06, 0.02, '#c98f5d'); l.position.set(0.12, 0.03, z); cab.add(l); });
  const books = [['#ff9ec4', 0.32], ['#9fd8ff', 0.27], ['#ffd23f', 0.3]];
  books.forEach(([c, h], i) => { const b = rbox(0.18, h, 0.06, 0.01, c); b.position.set(0, 0.55 + h / 2, -0.6 + i * 0.07); cab.add(b); });
  const speaker = rbox(0.14, 0.24, 0.14, 0.04, '#6b5b95'); speaker.position.set(0, 0.67, 0.65); cab.add(speaker);
  cab.add(cBody);
  cab.position.set(-ROOM + 0.23, 0, 0.45);
  room.add(cab);

  // floor lamp in the back-left corner
  const lamp = new THREE.Group();
  const lBase = mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.04, 24), '#c98f5d'); lBase.position.y = 0.02;
  const lPole = mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.55, 10), '#c98f5d'); lPole.position.y = 0.8;
  const lShade = mesh(new THREE.CylinderGeometry(0.17, 0.27, 0.32, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#fff1c9', emissive: '#ffcf7a', emissiveIntensity: 0.9, side: THREE.DoubleSide }));
  lShade.position.y = 1.65; lShade.castShadow = false;
  lamp.add(lBase, lPole, lShade);
  lamp.position.set(-2.55, 0, -2.55);
  room.add(lamp);
  const lampLight = new THREE.PointLight('#ffd59a', 0.9, 4, 2);
  lampLight.position.set(-2.5, 1.6, -2.45);
  room.add(lampLight);

  plant(room, -2.55, 2.5, 1.1);
  plant(room, 0.6, -2.6, 0.9);

  // pictures on the back wall: a heart and a star
  function picture(x, y, bg, draw) {
    const tex = canvasTex([128, 128], (g, w) => { g.fillStyle = bg; g.fillRect(0, 0, w, w); draw(g, w); });
    const f = rbox(0.56, 0.56, 0.05, 0.02, '#ffffff');
    const art = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), new THREE.MeshStandardMaterial({ map: tex }));
    art.position.z = 0.03;
    const p = new THREE.Group(); p.add(f, art);
    p.position.set(x, y, -ROOM + 0.03);
    room.add(p);
  }
  picture(1.1, 2.05, '#fff3f8', (g, w) => { g.fillStyle = '#ff74a6'; heartPath(g, w / 2, 30, 70); });
  picture(2.55, 2.15, '#e6f4ff', (g, w) => { g.fillStyle = '#ffd23f'; starPath(g, w / 2, w / 2, 40); });

  // floor footprints for walking around things: [minX, maxX, minZ, maxZ]
  addObstacle([-1.38, -0.62, -0.38, 0.38]);  // coffee table
  addObstacle([-3.0, -2.55, -0.43, 1.33]);   // TV cabinet
  addObstacle([-2.75, -2.35, -2.75, -2.35]); // floor lamp
  addObstacle([-2.75, -2.35, 2.3, 2.7]);     // plant (front)
  addObstacle([0.42, 0.78, -2.8, -2.42]);    // plant (back)
}
