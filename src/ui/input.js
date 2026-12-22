// Taps on the 3D scene: a tap on an object opens it, a tap on its bubble does nothing,
// a tap on the floor walks there (getting up first if she's sitting somewhere).
// Drags are left to the orbit controls for turning the room.
import * as THREE from 'three';
import { canvas, camera, world, roomView } from '../core/engine.js';
import { tween } from '../core/tween.js';
import { game } from '../core/state.js';
import { stationForTap, tappedBubble, openStation, leaveStay } from '../core/stations.js';
import { NAV, walkableNear } from '../nav/nav.js';
import { girl, walkTo } from '../girl/girl.js';

// little ring that pops where you tap
const markerMat = new THREE.MeshBasicMaterial({ color: '#ff74a6', transparent: true, depthWrite: false });
const marker = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.19, 40), markerMat);
marker.rotation.x = -Math.PI / 2;
marker.visible = false;
world.add(marker);
function showMarker(p) {
  marker.position.set(p.x, p.y + 0.025, p.z);
  marker.visible = true;
  tween(0.7, (k) => { marker.scale.setScalar(0.6 + k * 0.8); markerMat.opacity = 1 - k; }, (t) => t).then(() => { if (markerMat.opacity <= 0.01) marker.visible = false; });
}

// tap detection (ignore drags used for rotating the camera)
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downAt = null;
canvas.addEventListener('pointerdown', (e) => { downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; });
canvas.addEventListener('pointerup', async (e) => {
  if (!downAt) return;
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
  const quick = performance.now() - downAt.t < 600;
  downAt = null;
  if (moved > 12 || !quick) return;
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  if (game.state !== 'idle') return;
  if (tappedBubble(raycaster)) return;
  // taps go through Mila herself, so she's never in the way of the thing behind her
  const isHer = (o) => { for (; o; o = o.parent) if (o === girl) return true; return false; };
  const hits = raycaster.intersectObjects([world], true).filter((h) => h.object !== marker && h.object.visible && !h.object.isLine && !h.object.isSprite && !isHer(h.object));
  const st = stationForTap(raycaster, hits);
  if (st) { openStation(st.id); return; }
  if (roomView()) { roomView().tap(raycaster, showMarker); return; }
  // otherwise walk to where the tap meets the floor
  const p = new THREE.Vector3();
  if (!raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p)) return;
  p.x = Math.max(-NAV.half, Math.min(NAV.half, p.x));
  p.z = Math.max(-NAV.half, Math.min(NAV.half, p.z));
  const dest = walkableNear(p);
  showMarker(dest);
  await leaveStay(); // if she's sitting somewhere, she gets up first
  if (game.state === 'idle') walkTo(dest);
});
