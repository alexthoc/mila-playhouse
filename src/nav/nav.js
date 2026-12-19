// Navigation: a 10 cm grid over the floor with furniture blocked out, A* + path smoothing.
// Rooms call setRoomBounds(); every piece of furniture calls addObstacle() with its footprint.
// The grid is (re)built the first time a path is needed after something changed.
// Each room keeps its own bounds and obstacles: core/rooms.js calls useNavRoom(id) when she changes room.
import * as THREE from 'three';

const CELL = 0.1;
const GIRL_PAD = 0.22;
export const NAV = { cell: CELL, n: 60, origin: -3, half: 3 };
let navBlocked = new Uint8Array(NAV.n * NAV.n);
// furniture footprints in world x/z: [minX, maxX, minZ, maxZ], one list per room
const navRooms = { main: { half: 3, obstacles: [] } };
let navRoom = navRooms.main;
let OBSTACLES = navRoom.obstacles;
let dirty = true;

/** Switch to a room's walking area (empty the first time). Bounds and obstacles added after this go into that room. */
export function useNavRoom(id) {
  if (!navRooms[id]) navRooms[id] = { half: 3, obstacles: [] };
  navRoom = navRooms[id];
  OBSTACLES = navRoom.obstacles;
  setRoomBounds(navRoom.half);
}

/** Square room from -half to +half on x and z. */
export function setRoomBounds(half) {
  navRoom.half = half;
  NAV.half = half;
  NAV.origin = -half;
  NAV.n = Math.round((half * 2) / CELL);
  dirty = true;
}
/** Block out a rectangle of floor: [minX, maxX, minZ, maxZ] in world units. */
export function addObstacle(rect) {
  OBSTACLES.push(rect);
  dirty = true;
}
/** Block out a footprint given relative to a position: { x: [min, max], z: [min, max] }. */
export function addFootprint(pos, fp) {
  addObstacle([pos.x + fp.x[0], pos.x + fp.x[1], pos.z + fp.z[0], pos.z + fp.z[1]]);
}

function buildNav() {
  const ROOM = NAV.half;
  navBlocked = new Uint8Array(NAV.n * NAV.n);
  for (let j = 0; j < NAV.n; j++) for (let i = 0; i < NAV.n; i++) {
    const x = NAV.origin + (i + 0.5) * NAV.cell;
    const z = NAV.origin + (j + 0.5) * NAV.cell;
    let b = x < -ROOM + 0.3 || z < -ROOM + 0.3 || x > ROOM - 0.22 || z > ROOM - 0.22;
    for (const [x0, x1, z0, z1] of OBSTACLES) {
      if (x > x0 - GIRL_PAD && x < x1 + GIRL_PAD && z > z0 - GIRL_PAD && z < z1 + GIRL_PAD) { b = true; break; }
    }
    navBlocked[j * NAV.n + i] = b ? 1 : 0;
  }
  dirty = false;
}
const ready = () => { if (dirty) buildNav(); };
const clampI = (v) => Math.max(0, Math.min(NAV.n - 1, v));
export const cellOf = (v) => [clampI(Math.floor((v.x - NAV.origin) / NAV.cell)), clampI(Math.floor((v.z - NAV.origin) / NAV.cell))];
export const cellCenter = (i, j) => new THREE.Vector3(NAV.origin + (i + 0.5) * NAV.cell, 0, NAV.origin + (j + 0.5) * NAV.cell);
export const isFree = (i, j) => { ready(); return i >= 0 && j >= 0 && i < NAV.n && j < NAV.n && !navBlocked[j * NAV.n + i]; };
export function nearestFree(i, j) {
  if (isFree(i, j)) return [i, j];
  for (let r = 1; r < NAV.n; r++) {
    let best = null, bestD = Infinity;
    for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r || !isFree(i + di, j + dj)) continue;
      const d = di * di + dj * dj;
      if (d < bestD) { bestD = d; best = [i + di, j + dj]; }
    }
    if (best) return best;
  }
  return [i, j];
}
function lineFree(a, b) {
  const d = a.distanceTo(b);
  const steps = Math.ceil(d / 0.04);
  for (let k = 0; k <= steps; k++) {
    const t = k / Math.max(steps, 1);
    const [i, j] = cellOf({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
    if (!isFree(i, j)) return false;
  }
  return true;
}
export function findPath(fromV, toV) {
  const [si, sj] = nearestFree(...cellOf(fromV));
  const [gi, gj] = nearestFree(...cellOf(toV));
  const goal = isFree(...cellOf(toV)) ? new THREE.Vector3(toV.x, 0, toV.z) : cellCenter(gi, gj);
  const N = NAV.n, start = sj * N + si, end = gj * N + gi;
  const g = new Float32Array(N * N).fill(Infinity);
  const came = new Int32Array(N * N).fill(-1);
  const closed = new Uint8Array(N * N);
  const open = [[0, start]];
  g[start] = 0;
  const h = (c) => Math.hypot((c % N) - gi, Math.floor(c / N) - gj);
  while (open.length) {
    let bi = 0;
    for (let k = 1; k < open.length; k++) if (open[k][0] < open[bi][0]) bi = k;
    const [, cur] = open.splice(bi, 1)[0];
    if (cur === end) break;
    if (closed[cur]) continue;
    closed[cur] = 1;
    const ci = cur % N, cj = Math.floor(cur / N);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const ni = ci + di, nj = cj + dj;
      if (!isFree(ni, nj) || (di && dj && (!isFree(ci + di, cj) || !isFree(ci, cj + dj)))) continue;
      const nc = nj * N + ni;
      const ng = g[cur] + (di && dj ? 1.4142 : 1);
      if (ng < g[nc]) { g[nc] = ng; came[nc] = cur; open.push([ng + h(nc), nc]); }
    }
  }
  if (start !== end && came[end] < 0) return [];
  const cells = [];
  for (let c = end; c !== -1 && c !== start; c = came[c]) cells.push(c);
  cells.reverse();
  const raw = cells.map((c) => cellCenter(c % N, Math.floor(c / N)));
  raw.push(goal);
  // string-pull: keep only the waypoints needed to get around things
  const out = [];
  let from = new THREE.Vector3(fromV.x, 0, fromV.z);
  let k = 0;
  while (k < raw.length) {
    let far = k;
    for (let m = raw.length - 1; m > k; m--) if (lineFree(from, raw[m])) { far = m; break; }
    out.push(raw[far]);
    from = raw[far];
    k = far + 1;
  }
  return out;
}

/** The nearest walkable floor point to p (p itself if it's free). */
export function walkableNear(p) {
  const [fi, fj] = nearestFree(...cellOf(p));
  return isFree(...cellOf(p)) ? p : cellCenter(fi, fj);
}
