// Mila's Room: start-up. This file only wires the parts together; the game itself lives in the folders:
//   core/       engine, main loop, tweens, sparkles, saving, the shared "station" flow
//   nav/        walking grid and pathfinding
//   girl/       her body, animation and walking
//   customize/  clothes, hair and their panels (catalogue data in customize/catalog/)
//   objects/    things she can use (closet, dressing table...), one file each
//   rooms/      rooms, one folder each
//   mall/       the shopping mall, seen from the side, with one folder per shop
//   ui/         the side panel and tap handling
// See CLAUDE.md for how to add things without stepping on other work.
import * as THREE from 'three';
import { startLoop } from './core/loop.js';
import './core/sound.js'; // sound effects + the mute button
import './core/mood.js'; // how she feels: the face and bar top left
import './girl/upset.js'; // she stomps, and later throws a tantrum, when her mood gets low
import { game } from './core/state.js';
import { openStation, closeStation, leaveStay, stayingStation } from './core/stations.js';
import { registerRoom, startRoom, goToRoom, currentRoom } from './core/rooms.js';
import { findPath } from './nav/nav.js';
import { girl } from './girl/girl.js';
import { look, choose, chooseHair } from './customize/index.js';
import { renderPanel } from './ui/panel.js';
import './ui/input.js';
import { buildBedroom } from './rooms/bedroom/index.js';
import { buildLivingRoom } from './rooms/living/index.js';
import { buildBathroom } from './rooms/bathroom/index.js';
import { buildKitchen } from './rooms/kitchen/index.js';
import { buildHall } from './rooms/hall/index.js';
import { buildSchool } from './rooms/school/index.js';
import { buildPlayground, playgroundView } from './rooms/playground/index.js';
import { buildBallet } from './rooms/ballet/index.js';
import { buildMall, mallView } from './mall/index.js';

// rooms (one line each; the first one is where she starts)
registerRoom('bedroom', buildBedroom);
registerRoom('living', buildLivingRoom);
registerRoom('bathroom', buildBathroom);
registerRoom('kitchen', buildKitchen);
registerRoom('hall', buildHall);
registerRoom('school', buildSchool);
registerRoom('playground', buildPlayground, playgroundView);
registerRoom('ballet', buildBallet);
registerRoom('mall', buildMall, mallView);

startRoom('bedroom');
renderPanel('closet');
document.getElementById('loading').classList.add('gone');
startLoop();

// expose a tiny hook for automated testing
const openCloset = () => openStation('closet');
const openVanity = () => openStation('vanity');
window.__milasRoom = {
  openStation, closeStation, openCloset, openVanity, closeCloset: closeStation,
  choose, chooseHair, outfit: look,
  goToRoom, leaveStay,
  get room() { return currentRoom(); },
  get staying() { const s = stayingStation(); return s ? s.id : null; },
  findPath: (a, b) => findPath(new THREE.Vector3(a[0], 0, a[1]), new THREE.Vector3(b[0], 0, b[1])).map((v) => [+v.x.toFixed(2), +v.z.toFixed(2)]),
  get pos() { return [girl.position.x, girl.position.z]; },
  get state() { return game.state; },
};
