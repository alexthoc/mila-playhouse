// The classroom's furniture you can't use: the blackboard, the teacher's desk, the class's desks
// (with the classmates sitting at them), a clock, an alphabet strip and a plant.
// Mila's own empty desk is an object she can use (objects/school-desk.js), placed in index.js.
import * as THREE from 'three';
import { mat, mesh, rbox, canvasTex, heartPath, starPath } from '../../core/helpers.js';
import { addObstacle } from '../../nav/nav.js';
import { makeDesk, blockDesk } from '../../objects/school-desk.js';
import { seatChildren } from './classmates.js';
import { ROOM } from './shell.js';

// the desks: two rows of five, everyone facing the blackboard on the left wall (-x)
export const DESK_ROT = -Math.PI / 2;
export const ROWS = [-0.45, 1.35];                 // x of each row's chairs
export const PLACES = [-2.1, -1.05, 0, 1.05, 2.1]; // z of the desks along a row
export const MILA_DESK = [1, 3];                   // [row, place] of her empty desk

function blackboard(room) {
  const board = new THREE.Group();
  const W = 2.6, H = 1.2;
  const tex = canvasTex([512, 236], (g, w, h) => {
    g.fillStyle = '#2f5d46'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 40; i++) g.fillRect(Math.random() * w, Math.random() * h, 60, 3); // smudges
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.font = '900 62px "Trebuchet MS", sans-serif';
    g.textBaseline = 'middle';
    [['A', '#ffffff'], ['B', '#ffd1e4'], ['C', '#fff3a8']].forEach(([c, col], i) => { g.fillStyle = col; g.fillText(c, 30 + i * 56, 56); });
    [['1', '#bfe6ff'], ['2', '#ffffff'], ['3', '#ffd1e4']].forEach(([c, col], i) => { g.fillStyle = col; g.fillText(c, 36 + i * 56, 150); });
    // a sun, a flower and a house drawn in chalk
    g.strokeStyle = '#fff3a8'; g.lineWidth = 5;
    g.beginPath(); g.arc(300, 60, 26, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.beginPath(); g.moveTo(300 + Math.cos(a) * 34, 60 + Math.sin(a) * 34); g.lineTo(300 + Math.cos(a) * 46, 60 + Math.sin(a) * 46); g.stroke();
    }
    g.strokeStyle = '#ffd1e4';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      g.beginPath(); g.arc(300 + Math.cos(a) * 16, 168 + Math.sin(a) * 16, 11, 0, Math.PI * 2); g.stroke();
    }
    g.strokeStyle = '#bfffd0'; g.beginPath(); g.moveTo(300, 184); g.lineTo(300, 226); g.stroke();
    g.strokeStyle = '#ffffff';
    g.strokeRect(392, 110, 84, 70);
    g.beginPath(); g.moveTo(382, 112); g.lineTo(434, 62); g.lineTo(486, 112); g.stroke();
    g.strokeRect(422, 140, 24, 40);
    g.fillStyle = '#ffd1e4'; heartPath(g, 434, 18, 34);
  });
  const slate = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
  slate.position.z = 0.03;
  const frameMat = mat('#c98f5d', { roughness: 0.7 });
  const fT = rbox(W + 0.16, 0.08, 0.06, 0.02, frameMat); fT.position.set(0, H / 2 + 0.04, 0.03);
  const fB = fT.clone(); fB.position.y = -H / 2 - 0.04;
  const fL = rbox(0.08, H + 0.16, 0.06, 0.02, frameMat); fL.position.set(-W / 2 - 0.04, 0, 0.03);
  const fR = fL.clone(); fR.position.x = W / 2 + 0.04;
  const tray = rbox(W, 0.04, 0.12, 0.015, frameMat); tray.position.set(0, -H / 2 - 0.08, 0.08);
  board.add(slate, fT, fB, fL, fR, tray);
  ['#ffffff', '#ffd1e4', '#fff3a8'].forEach((c, i) => {
    const chalk = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 6), c);
    chalk.rotation.z = Math.PI / 2;
    chalk.position.set(-0.9 + i * 0.16, -H / 2 - 0.045, 0.1);
    board.add(chalk);
  });
  const eraser = rbox(0.14, 0.04, 0.06, 0.01, '#6b6b7a'); eraser.position.set(0.8, -H / 2 - 0.04, 0.1);
  board.add(eraser);
  board.rotation.y = Math.PI / 2;
  board.position.set(-ROOM + 0.01, 1.55, -0.35);
  room.add(board);
}

function teacherDesk(room) {
  const desk = new THREE.Group();
  const top = rbox(1.2, 0.06, 0.62, 0.02, '#c98f5d'); top.position.y = 0.76;
  const front = rbox(1.14, 0.6, 0.04, 0.02, '#e3b47c'); front.position.set(0, 0.42, 0.27);
  const sideL = rbox(0.05, 0.73, 0.58, 0.02, '#e3b47c'); sideL.position.set(-0.56, 0.37, 0);
  const sideR = sideL.clone(); sideR.position.x = 0.56;
  desk.add(top, front, sideL, sideR);
  // a shiny red apple, a pile of books and a cup of pencils
  const apple = mesh(new THREE.SphereGeometry(0.07, 14, 10), mat('#e8333f', { roughness: 0.35 }));
  apple.position.set(0.35, 0.85, 0.05);
  const stalk = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.04, 5), '#6b4128'); stalk.position.set(0.35, 0.93, 0.05);
  const leaf = mesh(new THREE.SphereGeometry(0.025, 8, 6), '#5fbf74'); leaf.scale.set(1.4, 0.3, 0.7); leaf.position.set(0.38, 0.93, 0.05);
  desk.add(apple, stalk, leaf);
  ['#6fb7ff', '#ffb020', '#b48be8'].forEach((c, i) => {
    const b = rbox(0.3, 0.06, 0.22, 0.01, c);
    b.position.set(-0.3, 0.82 + i * 0.06, 0);
    b.rotation.y = (i - 1) * 0.2;
    desk.add(b);
  });
  const cup = mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.12, 12), '#ff9ec4'); cup.position.set(0.05, 0.85, -0.12);
  desk.add(cup);
  ['#ffd23f', '#7ccf70', '#4c8fd6'].forEach((c, i) => {
    const p = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), c);
    p.position.set(0.04 + (i - 1) * 0.02, 0.93, -0.12);
    p.rotation.z = (i - 1) * 0.2;
    desk.add(p);
  });
  // facing the class (+x), in the back corner
  desk.rotation.y = Math.PI / 2;
  desk.position.set(-2.25, 0, -2.2);
  room.add(desk);
  addObstacle([-2.6, -1.9, -2.85, -1.55]);
}

function clock(room) {
  const face = canvasTex([128, 128], (g, w) => {
    const c = w / 2;
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(c, c, 60, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#4c8fd6';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.beginPath(); g.arc(c + Math.cos(a) * 48, c + Math.sin(a) * 48, i % 3 ? 3 : 6, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = '#333'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(c, c); g.lineTo(c, c - 38); g.stroke();
    g.beginPath(); g.moveTo(c, c); g.lineTo(c + 26, c + 8); g.stroke();
  });
  const rim = mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 24), '#ff74a6');
  rim.rotation.x = Math.PI / 2;
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24), new THREE.MeshStandardMaterial({ map: face, roughness: 0.6 }));
  dial.position.z = 0.03;
  const c = new THREE.Group();
  c.add(rim, dial);
  c.position.set(1.24, 2.5, -ROOM + 0.04);
  room.add(c);
}

// a row of colourful letter cards along the top of the left wall, over the board
function alphabet(room) {
  const cols = ['#ff7a7a', '#ffb020', '#ffd23f', '#7ccf70', '#4cc4d6', '#6fb7ff', '#b48be8', '#ff9ec4'];
  const letters = 'ABCDEFGHIJ';
  [...letters].forEach((ch, i) => {
    const tex = canvasTex([64, 64], (g, w) => {
      g.fillStyle = cols[i % cols.length]; g.fillRect(0, 0, w, w);
      g.fillStyle = '#ffffff'; g.font = '900 46px "Trebuchet MS", sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(ch, w / 2, w / 2 + 2);
    });
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
    card.rotation.y = Math.PI / 2;
    card.rotation.x = (i % 2 ? 1 : -1) * 0.06;
    card.position.set(-ROOM + 0.015, 2.62, -2.3 + i * 0.5);
    room.add(card);
  });
}

function plant(room, x, z) {
  const p = new THREE.Group();
  const pot = mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.3, 14), '#4cc4d6'); pot.position.y = 0.15;
  p.add(pot);
  const leafMat = mat('#5fbf74');
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const leaf = mesh(new THREE.SphereGeometry(0.11, 8, 6), leafMat);
    leaf.scale.set(0.6, 1.9, 0.35);
    leaf.position.set(Math.cos(a) * 0.12, 0.5 + (i % 3) * 0.08, Math.sin(a) * 0.12);
    leaf.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
    p.add(leaf);
  }
  p.position.set(x, 0, z);
  room.add(p);
  addObstacle([x - 0.2, x + 0.2, z - 0.2, z + 0.2]);
}

// gold stars for good work, pinned on the back wall between the window and the door
function stars(room) {
  const tex = canvasTex([256, 128], (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffb020'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
    ['#ffd23f', '#ff9ec4', '#9fd8ff', '#ffd23f', '#8fdcb0'].forEach((c, i) => { g.fillStyle = c; starPath(g, 34 + i * 47, h / 2, 20); });
  });
  const chart = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.3), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
  chart.position.set(1.24, 1.75, -ROOM + 0.015);
  room.add(chart);
}

export function buildFurniture(room) {
  blackboard(room);
  teacherDesk(room);
  clock(room);
  alphabet(room);
  stars(room);
  plant(room, -2.7, 2.6);

  // the class: two rows of desks, every seat taken except Mila's (4 girls, 5 boys, mixed up)
  const kinds = ['girl', 'girl', 'girl', 'girl', 'boy', 'boy', 'boy', 'boy', 'boy'].sort(() => Math.random() - 0.5);
  const chairs = [];
  ROWS.forEach((x, r) => PLACES.forEach((z, p) => {
    if (r === MILA_DESK[0] && p === MILA_DESK[1]) return;
    const { group, chair } = makeDesk(r * 5 + p);
    group.position.set(x, 0, z);
    group.rotation.y = DESK_ROT;
    room.add(group);
    blockDesk(group);
    chairs.push(chair);
  }));
  seatChildren(room, chairs, kinds);
}
