// The bathroom's furniture (nothing she can use yet): bath, sink with mirror, toilet, towels, bath mat, plant.
// When one of these becomes something she can use, move it to its own file in src/objects/.
import * as THREE from 'three';
import { mat, mesh, rbox, canvasTex } from '../../core/helpers.js';
import { addObstacle } from '../../nav/nav.js';
import { ROOM } from './shell.js';

const WHITE = '#ffffff';
const GOLD = '#ffd23f';

function bath(room) {
  const b = new THREE.Group();
  const L = 1.8, D = 0.86, H = 0.52;
  const body = rbox(L, H, D, 0.12, WHITE); body.position.y = 0.1 + H / 2;
  // a blue stripe round the outside
  const stripe = rbox(L + 0.01, 0.07, D + 0.01, 0.03, '#9fd8ff'); stripe.position.y = 0.32;
  // the rim, with the water just inside it
  const rimY = 0.1 + H + 0.04;
  const rimF = rbox(L, 0.09, 0.12, 0.04, WHITE); rimF.position.set(0, rimY, D / 2 - 0.06);
  const rimB = rimF.clone(); rimB.position.z = -D / 2 + 0.06;
  const rimL = rbox(0.14, 0.09, D, 0.04, WHITE); rimL.position.set(-L / 2 + 0.07, rimY, 0);
  const rimR = rimL.clone(); rimR.position.x = L / 2 - 0.07;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.24, D - 0.2), mat('#8fd3ff', { roughness: 0.15 }));
  water.rotation.x = -Math.PI / 2; water.position.y = 0.1 + H + 0.015;
  b.add(body, stripe, rimF, rimB, rimL, rimR, water);
  // bubbly foam
  const foam = mat('#ffffff', { roughness: 0.4 });
  const foamGeo = new THREE.SphereGeometry(1, 12, 10);
  [[-0.45, 0.05, 0.09], [-0.32, -0.12, 0.11], [-0.18, 0.1, 0.08], [0.2, -0.05, 0.1], [0.34, 0.12, 0.08], [0.46, -0.1, 0.09], [0.05, 0.16, 0.06], [-0.6, -0.15, 0.07]].forEach(([x, z, r]) => {
    const f = mesh(foamGeo, foam); f.scale.set(r, r * 0.6, r); f.position.set(x, 0.1 + H + 0.02, z); b.add(f);
  });
  // a rubber duck floating in the bubbles
  const duck = new THREE.Group();
  const dBody = mesh(new THREE.SphereGeometry(0.08, 14, 12), GOLD); dBody.scale.set(1.3, 0.85, 1);
  const dHead = mesh(new THREE.SphereGeometry(0.05, 14, 12), GOLD); dHead.position.set(0.07, 0.08, 0);
  const beak = mesh(new THREE.ConeGeometry(0.022, 0.05, 10), '#ff8c42'); beak.rotation.z = -Math.PI / 2; beak.position.set(0.13, 0.075, 0);
  const eyeGeo = new THREE.SphereGeometry(0.009, 8, 6);
  const eyeL = mesh(eyeGeo, '#333333'); eyeL.position.set(0.1, 0.1, 0.035);
  const eyeR = eyeL.clone(); eyeR.position.z = -0.035;
  duck.add(dBody, dHead, beak, eyeL, eyeR);
  duck.position.set(0.12, 0.1 + H + 0.03, 0.02); duck.rotation.y = 0.5;
  b.add(duck);
  // golden taps at the wall end
  const spout = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 12), GOLD);
  spout.rotation.x = Math.PI / 2; spout.position.set(-L / 2 + 0.22, rimY + 0.18, -D / 2 + 0.17);
  const riser = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 12), GOLD); riser.position.set(-L / 2 + 0.22, rimY + 0.09, -D / 2 + 0.06);
  [-0.11, 0.11].forEach((dx, i) => {
    const knob = mesh(new THREE.SphereGeometry(0.04, 12, 10), i ? '#9fd8ff' : '#ff9ec4');
    knob.position.set(-L / 2 + 0.22 + dx, rimY + 0.08, -D / 2 + 0.06); b.add(knob);
  });
  b.add(spout, riser);
  // little golden feet
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => {
    const foot = mesh(new THREE.SphereGeometry(0.06, 12, 10), GOLD);
    foot.position.set(sx * (L / 2 - 0.15), 0.06, sz * (D / 2 - 0.12)); b.add(foot);
  });
  b.position.set(0.85, 0, -ROOM + D / 2 + 0.02);
  room.add(b);
  addObstacle([0.85 - L / 2, 0.85 + L / 2, -ROOM, -ROOM + D + 0.02]);
}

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

function sink(room) {
  const s = new THREE.Group();
  const pedestal = mesh(new THREE.CylinderGeometry(0.1, 0.15, 0.78, 16), WHITE); pedestal.position.set(0.22, 0.39, 0);
  const basin = rbox(0.48, 0.18, 0.66, 0.08, WHITE); basin.position.set(0.25, 0.86, 0);
  const bowlIn = new THREE.Mesh(new THREE.CircleGeometry(0.18, 24), mat('#cdeaff')); bowlIn.rotation.x = -Math.PI / 2; bowlIn.scale.y = 1.3; bowlIn.position.set(0.28, 0.952, 0);
  const tapBase = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 12), GOLD); tapBase.position.set(0.07, 1.02, 0);
  const tapSpout = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 12), GOLD); tapSpout.rotation.z = Math.PI / 2; tapSpout.position.set(0.13, 1.09, 0);
  const hot = mesh(new THREE.SphereGeometry(0.03, 10, 8), '#ff9ec4'); hot.position.set(0.07, 0.99, -0.1);
  const cold = mesh(new THREE.SphereGeometry(0.03, 10, 8), '#9fd8ff'); cold.position.set(0.07, 0.99, 0.1);
  // a cup with two toothbrushes
  const cup = mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.1, 14), '#ffd1e4'); cup.position.set(0.14, 1.0, 0.24);
  [['#ff74a6', 0.2], ['#5ac8fa', -0.2]].forEach(([c, tilt]) => {
    const brush = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), c); brush.rotation.x = tilt; brush.position.set(0.14, 1.1, 0.24 + tilt * 0.1); s.add(brush);
  });
  // soap
  const soap = rbox(0.09, 0.04, 0.06, 0.02, '#b8f0ff'); soap.position.set(0.14, 0.97, -0.24);
  s.add(pedestal, basin, bowlIn, tapBase, tapSpout, hot, cold, cup, soap);

  // the mirror: an oval with a shiny pale-blue face and a white frame
  const shineTex = canvasTex([128, 160], (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, '#f2fbff'); grd.addColorStop(0.5, '#cfe9fb'); grd.addColorStop(1, '#e9f6ff');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineCap = 'round';
    g.lineWidth = 10; g.beginPath(); g.moveTo(26, 70); g.lineTo(62, 34); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(34, 92); g.lineTo(80, 46); g.stroke();
  });
  const mirror = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.34, 32), new THREE.MeshBasicMaterial({ map: shineTex, toneMapped: false }));
  glass.position.z = 0.025;
  const frame = mesh(new THREE.TorusGeometry(0.35, 0.045, 10, 40), WHITE); frame.position.z = 0.02;
  const bow = mesh(new THREE.SphereGeometry(0.05, 12, 10), '#ff9ec4'); bow.position.set(0, 0.4, 0.05);
  mirror.add(glass, frame, bow);
  mirror.scale.set(1, 1.25, 1);
  mirror.rotation.y = Math.PI / 2;
  mirror.position.set(0.0, 1.72, 0);
  s.add(mirror);
  // a small glass shelf under the mirror
  const shelf = rbox(0.14, 0.03, 0.6, 0.01, '#e9f6ff'); shelf.position.set(0.07, 1.2, 0);
  const bottle1 = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 12), '#b48be8'); bottle1.position.set(0.07, 1.27, -0.18);
  const bottle2 = mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.09, 12), '#8fdcb0'); bottle2.position.set(0.07, 1.26, 0.18);
  s.add(shelf, bottle1, bottle2);

  s.position.set(-ROOM, 0, -0.95);
  room.add(s);
  addObstacle([-ROOM, -ROOM + 0.52, -1.3, -0.6]);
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
  bath(room);
  toilet(room);
  sink(room);
  towels(room);
  rugs(room);
  plant(room, -2.55, 2.55);
}
