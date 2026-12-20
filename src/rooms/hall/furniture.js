// The entry hall's things you can't use (yet): the doors that don't lead anywhere yet,
// a runner rug, wall lamps and pictures.
// When one of these doors leads to a room, swap it for a placeDoor(...) line in index.js.
import * as THREE from 'three';
import { mesh, rbox, canvasTex, heartPath, starPath } from '../../core/helpers.js';
import { addObstacle } from '../../nav/nav.js';
import { ROOM, HALF_W } from './shell.js';

const DOOR_W = 0.86, DOOR_H = 1.95;

/**
 * A closed door. Same size and frame as objects/door.js so it can be swapped for a real one later.
 */
function sideDoor(room, x, z, rotY, color) {
  const d = new THREE.Group();
  const top = rbox(DOOR_W + 0.24, 0.14, 0.12, 0.04, '#ffffff'); top.position.set(0, DOOR_H + 0.07, 0);
  const sideL = rbox(0.12, DOOR_H + 0.07, 0.12, 0.04, '#ffffff'); sideL.position.set(-DOOR_W / 2 - 0.06, DOOR_H / 2, 0);
  const sideR = sideL.clone(); sideR.position.x = DOOR_W / 2 + 0.06;
  const leaf = rbox(DOOR_W - 0.02, DOOR_H - 0.02, 0.06, 0.03, color); leaf.position.set(0, DOOR_H / 2, 0);
  d.add(top, sideL, sideR, leaf);
  [1, -1].forEach((s) => {
    const pT = rbox(DOOR_W - 0.26, 0.62, 0.02, 0.04, '#ffffff'); pT.position.set(0, DOOR_H - 0.5, s * 0.035);
    const pB = rbox(DOOR_W - 0.26, 0.7, 0.02, 0.04, '#ffffff'); pB.position.set(0, 0.52, s * 0.035);
    const knob = mesh(new THREE.SphereGeometry(0.04, 14, 10), '#ffd23f'); knob.position.set(s * (DOOR_W / 2 - 0.12), 0.98, s * 0.06);
    d.add(pT, pB, knob);
  });
  d.position.set(x, 0, z);
  d.rotation.y = rotY;
  room.add(d);
}

function picture(room, x, y, z, rotY, draw) {
  const g = new THREE.Group();
  const fr = rbox(0.5, 0.5, 0.05, 0.03, '#ffffff');
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshStandardMaterial({ map: canvasTex([128, 128], draw), roughness: 0.9 }));
  pic.position.z = 0.03;
  g.add(fr, pic);
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  room.add(g);
}

function wallLamp(room, x, z, rotY) {
  const l = new THREE.Group();
  const plate = rbox(0.12, 0.2, 0.04, 0.02, '#ffd23f'); plate.position.z = 0.02;
  const arm = mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 8), '#ffd23f'); arm.rotation.x = Math.PI / 2; arm.position.set(0, 0, 0.1);
  const shade = mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.16, 18, 1, true), new THREE.MeshStandardMaterial({ color: '#fff1c9', emissive: '#ffcf7a', emissiveIntensity: 0.9, side: THREE.DoubleSide }));
  shade.position.set(0, 0.06, 0.18);
  shade.castShadow = false;
  l.add(plate, arm, shade);
  l.position.set(x, 1.95, z);
  l.rotation.y = rotY;
  room.add(l);
}

export function buildFurniture(room) {
  // the doors that don't lead anywhere yet (the left front one is the living room door, in index.js)
  sideDoor(room, -0.9, -ROOM, 0, '#c9b2ff');
  sideDoor(room, 1.2, -ROOM, 0, '#a8e2c4');
  sideDoor(room, -HALF_W, -1.1, Math.PI / 2, '#ffb3d1');

  // long runner rug down the middle
  const runnerTex = canvasTex([128, 512], (g, w, h) => {
    g.fillStyle = '#9fd8ff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; g.fillRect(10, 0, 8, h); g.fillRect(w - 18, 0, 8, h);
    g.fillStyle = '#fff3c9';
    for (let y = 40; y < h; y += 80) starPath(g, w / 2, y, 18);
  });
  const runner = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 4.4), new THREE.MeshStandardMaterial({ map: runnerTex, roughness: 1 }));
  runner.rotation.x = -Math.PI / 2;
  runner.position.set(0.3, 0.01, 0.4);
  runner.receiveShadow = true;
  room.add(runner);

  // lamps and pictures on the left wall, between the doors
  wallLamp(room, -HALF_W, -2.45, Math.PI / 2);
  wallLamp(room, -HALF_W, 2.6, Math.PI / 2);
  picture(room, -HALF_W + 0.03, 1.85, 0.15, Math.PI / 2, (g, w, h) => {
    g.fillStyle = '#e8f6ff'; g.fillRect(0, 0, w, h);
    ['#ff6b8b', '#ffa64d', '#ffe066', '#7ddc8a', '#62b6ff'].forEach((c, i) => {
      g.strokeStyle = c; g.lineWidth = 9;
      g.beginPath(); g.arc(w / 2, h * 0.75, 52 - i * 9, Math.PI, 0); g.stroke();
    });
  });
  picture(room, 0.15, 1.85, -ROOM + 0.03, 0, (g, w, h) => {
    g.fillStyle = '#3d3a7a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffe066'; starPath(g, w / 2, h / 2, 40);
  });
  picture(room, -HALF_W + 0.03, 1.2, 0.15, Math.PI / 2, (g, w, h) => {
    g.fillStyle = '#ffe1ec'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ff74a6'; heartPath(g, w / 2, h / 2 - 30, 60);
  });

  // the walking grid is a 6 x 6 square: block off the strips either side of the hall
  addObstacle([-ROOM, -HALF_W + 0.08, -ROOM, ROOM]);
  addObstacle([HALF_W, ROOM, -ROOM, ROOM]);
}
