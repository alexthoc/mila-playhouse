// The kitchen's furniture you can't use (yet): counters with a sink and a cooker, cupboards,
// a little table with two chairs, a plant. The fridge is something she can use (objects/fridge.js).
// When one of these becomes something she can use, move it to its own file in src/objects/.
import * as THREE from 'three';
import { mat, mesh, rbox } from '../../core/helpers.js';
import { addObstacle } from '../../nav/nav.js';
import { ROOM } from './shell.js';

const CT_H = 0.9, CT_D = 0.62;
const CT_X0 = -2.2, CT_X1 = ROOM - 0.02;

function plant(room, x, z, scale = 1) {
  const p = new THREE.Group();
  const pot = mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.3, 18), '#ff9ec4'); pot.position.y = 0.15;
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
  // counters along the back wall
  const len = CT_X1 - CT_X0, cx = (CT_X0 + CT_X1) / 2, cz = -ROOM + CT_D / 2;
  const body = rbox(len, CT_H - 0.1, CT_D - 0.04, 0.03, '#ffffff'); body.position.set(cx, (CT_H - 0.1) / 2 + 0.04, cz - 0.02);
  const kick = rbox(len - 0.04, 0.08, CT_D - 0.1, 0.02, '#a8e2c4'); kick.position.set(cx, 0.04, cz - 0.05);
  const top = rbox(len + 0.04, 0.07, CT_D + 0.02, 0.025, '#ffd1e4'); top.position.set(cx, CT_H - 0.03, cz);
  room.add(body, kick, top);
  // cupboard doors with round knobs (leaving room for the cooker)
  const doorCols = ['#a8e2c4', '#ffd36e', '#9fd8ff', '#c9b2ff'];
  const doorXs = [-1.85, -1.3, -0.75, 0.75, 2.25, 2.7];
  doorXs.forEach((x, i) => {
    const d = rbox(0.5, 0.66, 0.03, 0.03, doorCols[i % doorCols.length]); d.position.set(x, 0.47, -ROOM + CT_D - 0.03);
    const k = mesh(new THREE.SphereGeometry(0.028, 10, 8), '#ffffff'); k.position.set(x + (i % 2 ? -0.17 : 0.17), 0.68, -ROOM + CT_D);
    room.add(d, k);
  });
  // sink under the window, with a curvy tap
  const sink = rbox(0.7, 0.05, 0.42, 0.04, '#dfe9f2'); sink.position.set(0, CT_H + 0.005, cz);
  const basin = rbox(0.58, 0.02, 0.32, 0.02, '#b9cddd'); basin.position.set(0, CT_H + 0.025, cz);
  const sinkFront = rbox(0.58, 0.66, 0.03, 0.03, '#ffffff'); sinkFront.position.set(0, 0.47, -ROOM + CT_D - 0.03);
  room.add(sink, basin, sinkFront);
  const tapMat = mat('#c9d4de', { metalness: 0.4, roughness: 0.3 });
  const tapPost = mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.26, 10), tapMat); tapPost.position.set(0, CT_H + 0.13, -ROOM + 0.1);
  const tapNeck = mesh(new THREE.TorusGeometry(0.08, 0.02, 8, 16, Math.PI), tapMat);
  tapNeck.position.set(0, CT_H + 0.26, -ROOM + 0.18); tapNeck.rotation.y = Math.PI / 2;
  room.add(tapPost, tapNeck);
  // cooker: oven door with a window, four rings on top, a pot of soup
  const ovX = 1.5;
  const ov = rbox(0.66, 0.78, CT_D - 0.02, 0.03, '#ff9ec4'); ov.position.set(ovX, 0.47, cz);
  const ovDoor = rbox(0.56, 0.44, 0.03, 0.03, '#ffffff'); ovDoor.position.set(ovX, 0.4, -ROOM + CT_D);
  const ovWin = rbox(0.4, 0.24, 0.02, 0.02, '#5b4b80'); ovWin.position.set(ovX, 0.4, -ROOM + CT_D + 0.015);
  const ovBar = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.46, 10), '#ffd23f'); ovBar.rotation.z = Math.PI / 2; ovBar.position.set(ovX, 0.68, -ROOM + CT_D + 0.04);
  room.add(ov, ovDoor, ovWin, ovBar);
  [0, 1, 2].forEach((i) => {
    const kn = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 12), '#ffffff');
    kn.rotation.x = Math.PI / 2; kn.position.set(ovX - 0.16 + i * 0.16, 0.8, -ROOM + CT_D + 0.01);
    room.add(kn);
  });
  const hob = rbox(0.62, 0.02, 0.5, 0.02, '#3c3350'); hob.position.set(ovX, CT_H + 0.01, cz);
  room.add(hob);
  [[-0.15, -0.11], [0.15, -0.11], [-0.15, 0.11], [0.15, 0.11]].forEach(([dx, dz]) => {
    const ring = mesh(new THREE.TorusGeometry(0.075, 0.012, 6, 20), '#7a6a9a');
    ring.rotation.x = Math.PI / 2; ring.position.set(ovX + dx, CT_H + 0.025, cz + dz);
    room.add(ring);
  });
  const pot = mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.15, 18), '#9fd8ff'); pot.position.set(ovX - 0.15, CT_H + 0.1, cz - 0.11);
  const potLid = mesh(new THREE.SphereGeometry(0.125, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#9fd8ff');
  potLid.scale.y = 0.35; potLid.position.set(ovX - 0.15, CT_H + 0.175, cz - 0.11);
  const potKnob = mesh(new THREE.SphereGeometry(0.022, 10, 8), '#ffffff'); potKnob.position.set(ovX - 0.15, CT_H + 0.22, cz - 0.11);
  room.add(pot, potLid, potKnob);
  // cooker hood
  const hood = new THREE.Group();
  const hBody = mesh(new THREE.CylinderGeometry(0.16, 0.42, 0.32, 4, 1), '#ffffff'); hBody.rotation.y = Math.PI / 4; hBody.scale.set(1, 1, 0.62);
  const hChim = rbox(0.24, 0.7, 0.2, 0.02, '#ffffff'); hChim.position.y = 0.5;
  hood.add(hBody, hChim);
  hood.position.set(ovX, 2.0, -ROOM + 0.2);
  room.add(hood);
  // wall cupboards at each end
  [[-1.55, 1.2, '#a8e2c4'], [2.45, 0.9, '#c9b2ff']].forEach(([x, w, c]) => {
    const cb = rbox(w, 0.62, 0.36, 0.03, '#ffffff'); cb.position.set(x, 2.05, -ROOM + 0.18);
    room.add(cb);
    const n = Math.round(w / 0.45);
    for (let i = 0; i < n; i++) {
      const dw = w / n - 0.06, dx = x - w / 2 + (i + 0.5) * (w / n);
      const d = rbox(dw, 0.54, 0.03, 0.03, c); d.position.set(dx, 2.05, -ROOM + 0.37);
      const k = mesh(new THREE.SphereGeometry(0.025, 10, 8), '#ffffff'); k.position.set(dx + (i % 2 ? -dw / 2 + 0.06 : dw / 2 - 0.06), 1.86, -ROOM + 0.4);
      room.add(d, k);
    }
  });
  // on the counter: a toaster, a cake stand with a cupcake, a jar of cookies
  const toaster = rbox(0.26, 0.17, 0.15, 0.05, '#ffd36e'); toaster.position.set(-1.7, CT_H + 0.085, cz);
  const slot = rbox(0.16, 0.01, 0.03, 0.005, '#5b4b80'); slot.position.set(-1.7, CT_H + 0.175, cz);
  const toast = rbox(0.13, 0.06, 0.02, 0.01, '#e8b872'); toast.position.set(-1.7, CT_H + 0.2, cz);
  room.add(toaster, slot, toast);
  const jar = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 16), new THREE.MeshStandardMaterial({ color: '#e6f6ff', transparent: true, opacity: 0.7, roughness: 0.1 }));
  jar.position.set(-1.1, CT_H + 0.11, cz - 0.05);
  const jarLid = mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.04, 16), '#ff74a6'); jarLid.position.set(-1.1, CT_H + 0.24, cz - 0.05);
  room.add(jar, jarLid);
  [0.05, 0.1, 0.15].forEach((y, i) => {
    const c = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 14), '#c98f5d');
    c.position.set(-1.1 + (i - 1) * 0.02, CT_H + y, cz - 0.05); c.rotation.z = (i - 1) * 0.3;
    room.add(c);
  });
  const stand = mesh(new THREE.CylinderGeometry(0.15, 0.06, 0.1, 18), '#ffffff'); stand.position.set(2.5, CT_H + 0.05, cz);
  const cake = mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.08, 14), '#ffb3d1'); cake.position.set(2.5, CT_H + 0.14, cz);
  const icing = mesh(new THREE.SphereGeometry(0.075, 14, 10), '#ffffff'); icing.scale.y = 0.7; icing.position.set(2.5, CT_H + 0.19, cz);
  const cherry = mesh(new THREE.SphereGeometry(0.025, 10, 8), '#ff4d6d'); cherry.position.set(2.5, CT_H + 0.25, cz);
  room.add(stand, cake, icing, cherry);

  // little round table with two chairs and a fruit bowl
  const table = new THREE.Group();
  const tTop = mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 32), '#ffffff'); tTop.position.y = 0.66;
  const cloth = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.008, 24), '#ffc2dc'); cloth.position.y = 0.69;
  const tStem = mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.62, 12), '#c98f5d'); tStem.position.y = 0.33;
  const tFoot = mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.04, 20), '#c98f5d'); tFoot.position.y = 0.02;
  const bowl = mesh(new THREE.SphereGeometry(0.13, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#ffd36e', { side: THREE.DoubleSide }));
  bowl.position.y = 0.82;
  table.add(tTop, cloth, tStem, tFoot, bowl);
  [['#ff6b6b', -0.05, 0.02], ['#7ccf70', 0.05, -0.03], ['#ff9f43', 0.0, 0.06]].forEach(([c, x, z]) => {
    const f = mesh(new THREE.SphereGeometry(0.055, 12, 10), c); f.position.set(x, 0.8, z); table.add(f);
  });
  const banana = mesh(new THREE.TorusGeometry(0.07, 0.022, 8, 14, Math.PI * 0.8), '#ffe14d');
  banana.position.set(0.03, 0.84, -0.02); banana.rotation.set(-1.2, 0, 0.6);
  table.add(banana);
  function chair(x, z, rot, col) {
    const c = new THREE.Group();
    const seat = rbox(0.38, 0.06, 0.38, 0.03, col); seat.position.y = 0.42;
    const back = rbox(0.38, 0.42, 0.05, 0.03, col); back.position.set(0, 0.66, -0.17);
    const heart = mesh(new THREE.SphereGeometry(0.05, 10, 8), '#ffffff'); heart.scale.z = 0.3; heart.position.set(0, 0.7, -0.14);
    c.add(seat, back, heart);
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => {
      const leg = mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.4, 8), '#c98f5d'); leg.position.set(sx * 0.15, 0.2, sz * 0.15); c.add(leg);
    });
    c.position.set(x, 0, z); c.rotation.y = rot;
    table.add(c);
  }
  chair(-0.62, 0.0, Math.PI / 2, '#a8e2c4');
  chair(0.0, -0.62, 0, '#ffd36e');
  table.position.set(1.15, 0, 0.75);
  room.add(table);

  plant(room, -2.55, 2.55, 1.1);
  plant(room, 2.6, -1.95, 0.9);

  // floor footprints for walking around things: [minX, maxX, minZ, maxZ]
  addObstacle([CT_X0 - 0.02, ROOM, -ROOM, -ROOM + CT_D + 0.02]); // counters
  addObstacle([0.3, 1.65, -0.1, 1.25]);   // table and chairs
  addObstacle([-2.75, -2.35, 2.35, 2.75]); // plant (front)
  addObstacle([2.4, 2.8, -2.15, -1.75]);   // plant (by the counter)
}
