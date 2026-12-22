// Rooms and moving between them. Each room registers once in main.js with registerRoom(id, build);
// build() makes the room's group (added to `world`) and is only run the first time she goes there.
// Only the room she's in is in the scene, so taps, walking and bubbles only see that room.
// A door (objects/door.js) calls goToRoom(); arrivalFrom() says where she appears when she comes in.
import { world, camera, controls, homePosition, homeTarget, setRoomView, freeCamera } from './engine.js';
import { tween } from './tween.js';
import { game } from './state.js';
import { setStationRoom } from './stations.js';
import { useNavRoom } from '../nav/nav.js';
import { placeGirl, setFloor } from '../girl/girl.js';

const rooms = {};
let current = null;
const fade = document.getElementById('fade');

/** id: 'bedroom', 'living'... build(): makes the room and returns its group. view: its own camera, if any (core/engine.js). */
export function registerRoom(id, build, view = null) {
  rooms[id] = { id, build, view, group: null, arrivals: {} };
}
export const currentRoom = () => current;

/** While a room is being built: where she stands (and faces) when she comes in from room `from`. */
export function arrivalFrom(from, spot, face) {
  rooms[current].arrivals[from] = { spot: spot.clone(), face };
}

function show(id) {
  const prev = current;
  if (prev && rooms[prev].group) world.remove(rooms[prev].group);
  current = id;
  const r = rooms[id];
  useNavRoom(id);
  setStationRoom(id);
  setRoomView(r.view);
  setFloor(0);
  if (!r.group) r.group = r.build();
  else world.add(r.group);
  const a = prev && r.arrivals[prev];
  if (a) placeGirl(a.spot, a.face);
  if (r.view) r.view.enter();
  camera.position.copy(homePosition());
  controls.target.copy(homeTarget());
  freeCamera();
  if (controls.enabled) controls.update();
}

/** Show the first room straight away (no fade). */
export function startRoom(id) { show(id); }

/** Fade out, swap rooms, put her at the door she came in by, fade back in. */
export async function goToRoom(id) {
  if (!rooms[id] || id === current || game.state === 'panel') return;
  const prevState = game.state;
  game.state = 'busy';
  fade.classList.add('on');
  await tween(0.35, (k) => { fade.style.opacity = k; });
  show(id);
  await tween(0.45, (k) => { fade.style.opacity = 1 - k; });
  fade.classList.remove('on');
  game.state = prevState;
}
