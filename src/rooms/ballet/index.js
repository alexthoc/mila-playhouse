// PREVIEW ONLY (issue 93): the ballet studio. Mirrors and a barre on the left wall, piano and windows at the back.
import * as THREE from 'three';
import { world, camera, controls } from '../../core/engine.js';
import { onTick } from '../../core/loop.js';
import { setRoomBounds } from '../../nav/nav.js';
import { girl, placeGirl } from '../../girl/girl.js';
import { likeMom } from '../../family/dress-up.js';
import { placeDoor } from '../../objects/door.js';
import { makeBadge } from '../../objects/props.js';
import { ROOM, buildShell } from './shell.js';
import { buildFurniture, BARRE_X } from './furniture.js';
import { buildDancer } from './dancers.js';

export function buildBallet() {
  const room = new THREE.Group();
  world.add(room);
  setRoomBounds(ROOM);
  buildShell(room);
  buildFurniture(room);
  placeDoor(room, 2.15, -ROOM, 0, 'hall', '#c9a6f2', '', { icon: 'home' });

  const teacher = likeMom({ name: 'ballet-teacher', hair: '#4a2f28', style: 'bun', tie: '#b48be8', dress: '#9b7bd8', flowers: '#9b7bd8' });
  teacher.root.position.set(-0.45, 0, -1.55); teacher.root.rotation.y = 0.5;
  room.add(teacher.root);
  onTick((dt, t) => { if (room.parent) teacher.update(dt, t, false, 0); });
  const badge = makeBadge((g) => { // a pair of ballet shoes
    g.strokeStyle = '#ff8fbd'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-24, -4); g.bezierCurveTo(-34, -40, 22, -40, 0, -68); g.moveTo(24, -4); g.bezierCurveTo(34, -40, -22, -40, 0, -68); g.stroke();
    [-1, 1].forEach((s) => { g.fillStyle = '#ff8fbd'; g.beginPath(); g.ellipse(s * 24, 24, 19, 42, s * -0.12, 0, 7); g.fill(); g.fillStyle = '#ffd9e8'; g.beginPath(); g.ellipse(s * 24, 8, 11, 21, s * -0.12, 0, 7); g.fill(); });
  });
  badge.position.set(-0.45, 2.5, -1.55); room.add(badge);

  const put = (look, x, z, r) => { const d = buildDancer(look); d.root.position.set(x, 0, z); d.root.rotation.y = r; room.add(d.root); return d; };
  const mila = put({ style: 'pigtails', ribbon: '#ff74a6', tutu: '#ff9cc6', frill: '#ffc4dd', pose: 'crown' }, 0.75, 0.75, 0.7);
  const others = [
    put({ style: 'bun', hair: 'black', ribbon: '#b48be8', eyes: '#5d9a5a', tutu: '#c9a6f2', frill: '#e2d0fb', pose: 'crown' }, 1.75, -0.65, 0.7),
    put({ style: 'bun', hair: 'blond', ribbon: '#6fb7ff', eyes: '#4f8fd0', tutu: '#9fd3f7', frill: '#d3ecfd', pose: 'crown' }, -0.55, 1.75, 0.7),
    put({ style: 'ponytail', hair: 'brown', ribbon: '#4cc47a', eyes: '#8a6a3a', tutu: '#a5e3c4', frill: '#d5f5e4', pose: 'barre' }, BARRE_X + 0.42, 0.9, 0),
    put({ style: 'bun', hair: 'brown', ribbon: '#ffb020', eyes: '#4f8fd0', tutu: '#ffe08a', frill: '#fff2c4', pose: 'barre' }, BARRE_X + 0.42, -0.75, 0),
  ];
  placeGirl(new THREE.Vector3(60, 0, 60), 0);
  girl.visible = false; // Mila is one of the dancers in this preview
  window.__preview = { mila, others, camera, controls, teacher, badge, THREE };
  return room;
}
