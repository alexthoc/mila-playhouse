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
/** Where the camera sits when nothing is open. */
export function homePosition() {
  return HOME_TARGET.clone().addScaledVector(HOME_DIR, homeDistance);
}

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

export function flyCamera(toPos, toTarget, dur, panelOpen) {
  const fromPos = camera.position.clone();
  const fromTarget = controls.target.clone();
  const fromOff = { ...view };
  const ps = panelSize();
  const toOff = panelOpen ? { offX: ps.x / 2, offY: ps.y / 2 } : { offX: 0, offY: 0 };
  return tween(dur, (k) => {
    camera.position.lerpVectors(fromPos, toPos, k);
    controls.target.lerpVectors(fromTarget, toTarget, k);
    view.offX = fromOff.offX + (toOff.offX - fromOff.offX) * k;
    view.offY = fromOff.offY + (toOff.offY - fromOff.offY) * k;
    applyView();
  });
}
