// The bathroom's furniture she can't use (yet): toilet, towels, basket, bath mat, rugs, plant.
// The bath and the sink are things she can use: they live in src/objects/bath.js and sink.js.
// When one of these becomes something she can use, move it to its own file in src/objects/.
import * as THREE from 'three';
import { mat, mesh, rbox, canvasTex } from '../../core/helpers.js';
import { addObstacle } from '../../nav/nav.js';
import { ROOM } from './shell.js';

const WHITE = '#ffffff';
const GOLD = '#ffd23f';

function toilet(room) {
  const t = new THREE.Group();
  const tank = rbox(0.48, 0.5, 0.2, 0.06, WHITE); tank.position.set(0, 0.72, -0.18);
  const tankLid = rbox(0.52, 0.06, 0.24, 0.03, '#9fd8ff'); tankLid.position.set(0, 0.99, -0.18);
  const flush = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 14), GOLD); flush.position.set(0, 1.03, -0.18);
  const base = mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.3, 18), WHITE); base.scale.z = 1.2; base.position.set(0, 0.15, 0.08);
  const bowl = mesh(new THREE.CylinderGeometry(0.21, 0.15, 0.16, 20), WHITE); bowl.scale.z = 1.25; bowl.position.set(0, 0.36, 0.1);
  const seat = mesh(new THREE.TorusGeometry(0.17, 0.04, 10, 24), '#9fd8ff'); seat.rotation.x = -Math.PI / 2; seat.scale.y = 1.25; seat.position.set(0, 0.46, 0.1);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.15, 20), mat('#cdeaff')); hole.rotation.x = -Math.PI / 2; hole.scale.y = 1.2; hole.position.set(0, 0.43, 0.1);
  // the lid stands up against the tank
  const lid = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 22), '#9fd8ff'); lid.scale.z = 1.2;
  lid.rotation.x = Math.PI / 2 - 0.12; lid.position.set(0, 0.68, -0.05);
  t.add(tank, tankLid, flush, base, bowl, hole, seat, lid);
  t.position.set(2.4, 0, -ROOM + 0.3);
  room.add(t);
  addObstacle([2.1, 2.7, -ROOM, -ROOM + 0.66]);

  // toilet roll on the wall beside it
  const holder = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8), GOLD); holder.rotation.z = Math.PI / 2;
  const roll = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 16), WHITE); roll.rotation.z = Math.PI / 2;
  const r = new THREE.Group(); r.add(holder, roll);
  r.position.set(2.82, 0.72, -ROOM + 0.1);
  room.add(r);
}

function towels(room) {
  // a golden rail on the back wall with two fluffy towels
  const rail = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 10), GOLD); rail.rotation.z = Math.PI / 2; rail.position.set(-1.55, 1.45, -ROOM + 0.1);
  const brackets = [-0.43, 0.43].map((dx) => { const b = mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.1, 8), GOLD); b.rotation.x = Math.PI / 2; b.position.set(-1.55 + dx, 1.45, -ROOM + 0.05); return b; });
  room.add(rail, ...brackets);
  [['#ff9ec4', -1.75, 0.72], ['#ffffff', -1.33, 0.6]].forEach(([c, x, h]) => {
    const towel = rbox(0.36, h, 0.06, 0.02, c); towel.position.set(x, 1.47 - h / 2, -ROOM + 0.12); room.add(towel);
    const band = rbox(0.37, 0.05, 0.065, 0.015, c === '#ffffff' ? '#9fd8ff' : '#ffffff'); band.position.set(x, 1.47 - h + 0.12, -ROOM + 0.12); room.add(band);
  });
  // a basket underneath for dirty clothes
  const basket = mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.5, 18), '#f3d9b1'); basket.position.set(-2.5, 0.25, -2.5);
  const lid = mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 18), '#e5c48f'); lid.position.set(-2.5, 0.52, -2.5);
  const knob = mesh(new THREE.SphereGeometry(0.04, 10, 8), '#ff9ec4'); knob.position.set(-2.5, 0.56, -2.5);
  room.add(basket, lid, knob);
  addObstacle([-2.75, -2.25, -2.75, -2.25]);
}

function rugs(room) {
  // a fluffy cloud-shaped bath mat by the bath
  const cloud = new THREE.Shape();
  cloud.moveTo(-0.5, -0.15);
  cloud.bezierCurveTo(-0.7, -0.15, -0.7, 0.2, -0.45, 0.2);
  cloud.bezierCurveTo(-0.4, 0.38, -0.1, 0.38, -0.05, 0.25);
  cloud.bezierCurveTo(0.05, 0.42, 0.38, 0.4, 0.4, 0.2);
  cloud.bezierCurveTo(0.68, 0.22, 0.7, -0.15, 0.5, -0.15);
  cloud.closePath();
  const matMesh = mesh(new THREE.ExtrudeGeometry(cloud, { depth: 0.025, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.01, bevelSegments: 2 }), '#ffc2dc');
  matMesh.rotation.x = -Math.PI / 2; matMesh.position.set(0.85, 0.002, -1.75);
  matMesh.castShadow = false;
  room.add(matMesh);
  // round blue rug in front of the sink
  const rugTex = canvasTex([256, 256], (g, w) => {
    const c = w / 2;
    ['#9fd8ff', '#e9f6ff', '#b8e3ff', '#ffffff'].forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, c - i * 30, 0, Math.PI * 2); g.fill(); });
  });
  const rug = new THREE.Mesh(new THREE.CircleGeometry(0.5, 32), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 1 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(-2.1, 0.01, -0.95);
  rug.receiveShadow = true;
  room.add(rug);
  // a big fluffy rug in the middle with a ring of bubbles
  const bigTex = canvasTex([512, 512], (g, w) => {
    const c = w / 2;
    ['#ffffff', '#b8e3ff', '#ffffff', '#ffd1e4', '#ffffff'].forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, c - i * 44, 0, Math.PI * 2); g.fill(); });
    g.fillStyle = '#9fd8ff';
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; g.beginPath(); g.arc(c + Math.cos(a) * 200, c + Math.sin(a) * 200, 12, 0, Math.PI * 2); g.fill(); }
  });
  const big = new THREE.Mesh(new THREE.CircleGeometry(1.05, 40), new THREE.MeshStandardMaterial({ map: bigTex, roughness: 1 }));
  big.rotation.x = -Math.PI / 2; big.position.set(0.2, 0.011, 0.55);
  big.receiveShadow = true;
  room.add(big);
}

function plant(room, x, z) {
  const p = new THREE.Group();
  const pot = mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.28, 18), '#9fd8ff'); pot.position.y = 0.14;
  p.add(pot);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const leaf = mesh(new THREE.SphereGeometry(0.1, 10, 8), mat('#5fbf74'));
    leaf.scale.set(0.6, 1.9, 0.35);
    leaf.position.set(Math.cos(a) * 0.12, 0.48 + (i % 3) * 0.07, Math.sin(a) * 0.12);
    leaf.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
    p.add(leaf);
  }
  p.position.set(x, 0, z);
  room.add(p);
  addObstacle([x - 0.2, x + 0.2, z - 0.2, z + 0.2]);
}

export function buildFurniture(room) {
  toilet(room);
  towels(room);
  rugs(room);
  plant(room, -2.55, 2.55);
}
