// Renderer, scene, camera, orbit controls, lights and camera framing.
// `world` is the group everything in the game is added to (rooms, the girl, sparkles, bubbles).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { tween } from './tween.js';

export const canvas = document.getElementById('scene');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);

export const HOME_TARGET = new THREE.Vector3(-0.1, 0.9, -0.4);
export const HOME_DIR = new THREE.Vector3(7.2, 6.0, 8.6).normalize();
let homeDistance = 12.2;
// A room can bring its own camera instead of the usual corner view (the mall is seen flat from the side).
// view = { home(): { pos, target } for where she is now, panelDir: which way the camera looks at her from
//   when a panel is open, held: true while something else (a panel, the car ride) moves the camera,
//   enter(): she just came in, travel(spot): walk there her own way, tap(raycaster, showMarker): a tap on no object }
let ownView = null;
export const roomView = () => ownView;
/** Called by core/rooms.js: the camera for the room she's in, or null for the usual one. */
export function setRoomView(v) {
  ownView = v;
  if (!v) aimSun(0, 0);
}
/** Where the camera sits when nothing is open. */
export function homePosition() {
  if (ownView) return ownView.home().pos;
  return HOME_TARGET.clone().addScaledVector(HOME_DIR, homeDistance);
}

/** What the camera looks at when nothing is open. */
export const homeTarget = () => (ownView ? ownView.home().target : HOME_TARGET.clone());

export const controls = new OrbitControls(camera, canvas);
controls.enablePan = false;
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.rotateSpeed = 0.6;
controls.minPolarAngle = 0.55;
controls.maxPolarAngle = 1.2;
const homeAzimuth = Math.atan2(HOME_DIR.x, HOME_DIR.z);
controls.minAzimuthAngle = homeAzimuth - 0.45;
controls.maxAzimuthAngle = homeAzimuth + 0.45;
controls.target.copy(HOME_TARGET);

// ---------------------------------------------------------------------------
// Lights
// ---------------------------------------------------------------------------
scene.add(new THREE.HemisphereLight('#fff4ea', '#b9a4d6', 1.15));
const sun = new THREE.DirectionalLight('#fff1dc', 2.2);
sun.position.set(6, 9, 6);
sun.target.position.set(0, 0, -0.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -5; sun.shadow.camera.right = 5;
sun.shadow.camera.top = 5; sun.shadow.camera.bottom = -5;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 25;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;
sun.shadow.radius = 4;
scene.add(sun, sun.target);
/**
 * Move the sun's shadow area to around (x, y): only needed by places wider than a room.
 * front: shine from the front instead of the corner, for a room seen flat from the side.
 */
export function aimSun(x, y, front = false) {
  if (front) sun.position.set(2.5 + x, 6 + y, 10);
  else sun.position.set(6 + x, 9 + y, 6);
  sun.target.position.set(x, y, -0.5);
}
const fill = new THREE.DirectionalLight('#cfe3ff', 0.45);
fill.position.set(-4, 5, 7);
scene.add(fill);

export const world = new THREE.Group();
scene.add(world);

// ---------------------------------------------------------------------------
// Camera framing (with view offset so the girl stays clear of the panel)
// ---------------------------------------------------------------------------
const view = { offX: 0, offY: 0 };
export const screen = { W: 1, H: 1 };
export function panelSize() {
  const { W, H } = screen;
  const landscape = W >= H * 1.05;
  return landscape ? { x: Math.min(430, W * 0.42), y: 0 } : { x: 0, y: Math.min(H * 0.46, 470) };
}
function resize() {
  screen.W = window.innerWidth; screen.H = window.innerHeight;
  renderer.setSize(screen.W, screen.H, false);
  camera.aspect = screen.W / screen.H;
  homeDistance = screen.W / screen.H < 1 ? 16.2 : 12.2;
  controls.minDistance = 4;
  controls.maxDistance = homeDistance + 2;
  applyView();
}
function applyView() {
  if (view.offX || view.offY) camera.setViewOffset(screen.W, screen.H, view.offX, view.offY, screen.W, screen.H);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', () => { resize(); });
resize();
camera.position.copy(homePosition());
controls.update();

let flight = 0;
/** Move the camera. A new flight takes over from one that's still going (that one stops, but its promise still ends on time). */
export function flyCamera(toPos, toTarget, dur, panelOpen) {
  const mine = ++flight;
  const fromPos = camera.position.clone();
  const fromTarget = controls.target.clone();
  const fromOff = { ...view };
  const ps = panelSize();
  const toOff = panelOpen ? { offX: ps.x / 2, offY: ps.y / 2 } : { offX: 0, offY: 0 };
  return tween(dur, (k) => {
    if (mine !== flight) return;
    camera.position.lerpVectors(fromPos, toPos, k);
    controls.target.lerpVectors(fromTarget, toTarget, k);
    view.offX = fromOff.offX + (toOff.offX - fromOff.offX) * k;
    view.offY = fromOff.offY + (toOff.offY - fromOff.offY) * k;
    applyView();
  });
}

/** Give the camera back to her finger (turning the room). A room with its own view does its own moving. */
export function freeCamera() { controls.enabled = !ownView; }
/** Fly back to the normal view of the room. */
export async function flyHome(dur) {
  const v = ownView;
  if (v) v.held = true;
  await flyCamera(homePosition(), homeTarget(), dur, false);
  if (v) v.held = false;
}
