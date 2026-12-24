// The Christmas tree: tap it and she walks over, twirls, and the tree plays a Christmas song.
// The lights flash along with the tune, the star spins and little music notes float up.
// Each tap plays the next song: Jingle Bells, We Wish You a Merry Christmas, Deck the Halls.
import * as THREE from 'three';
import { mat, mesh, rbox, canvasTex } from '../core/helpers.js';
import { onTick } from '../core/loop.js';
import { burst } from '../core/sparkles.js';
import { registerStation } from '../core/stations.js';
import { sfx, tone, noise } from '../core/sound.js';
import { addObstacle } from '../nav/nav.js';
import { girl, twirl } from '../girl/girl.js';
import { makeBadge } from './props.js';

// ---------------------------------------------------------------------------
// The tree: three green tiers on a trunk in a red pot, a glowing star on top,
// shiny baubles, twinkly fairy lights and presents underneath. Built at the origin.
// ---------------------------------------------------------------------------
const tree = new THREE.Group();
const potMat = new THREE.MeshStandardMaterial({ color: '#d93a3a', roughness: 0.78 });
const pot = mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.3, 16), potMat); pot.position.y = 0.15;
const potRim = mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 16), '#ffd23f'); potRim.position.y = 0.3;
const trunk = mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.25, 10), '#8a5a3b'); trunk.position.y = 0.4;
tree.add(pot, potRim, trunk);
const green = mat('#2f9e5b');
[[0.62, 0.62, 0.78], [0.5, 0.55, 1.13], [0.36, 0.48, 1.45]].forEach(([r, h, y]) => { // [radius, height, centre y]
  const c = mesh(new THREE.ConeGeometry(r, h, 9), green); c.position.y = y; tree.add(c);
});

// star on top
const sShape = new THREE.Shape();
for (let i = 0; i < 10; i++) {
  const a = Math.PI / 2 + (i * Math.PI) / 5;
  const rr = i % 2 ? 0.065 : 0.15;
  if (i === 0) sShape.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else sShape.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
}
const starGeo = new THREE.ExtrudeGeometry(sShape, { depth: 0.04, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 });
starGeo.translate(0, 0, -0.02);
const starMat = new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ffb800', emissiveIntensity: 0.8, roughness: 0.78 });
const star = mesh(starGeo, starMat);
star.position.set(0, 1.83, 0);
tree.add(star);

// baubles and fairy lights spiral round the tiers
const baubleCols = ['#e0312f', '#ffd23f', '#5ac8fa', '#ff74a6', '#b28dff'];
const lightMats = ['#fff3a0', '#ff9fc6', '#9fe8ff'].map((c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1 }));
const point = (k, out) => { // k: 0 bottom .. 1 top, on the cone surface
  const y = 0.5 + k * 1.15;
  const r = (1 - k) * 0.6 + 0.05;
  const a = k * Math.PI * 7;
  return [Math.cos(a) * (r + out), y, Math.sin(a) * (r + out)];
};
for (let i = 0; i < 14; i++) {
  const k = (i + 0.5) / 14;
  const b = mesh(new THREE.SphereGeometry(0.05, 12, 10), mat(baubleCols[i % baubleCols.length], { roughness: 0.25, metalness: 0.3 }));
  const [bx, by, bz] = point(k, 0.03); const off = Math.PI * 0.55;
  b.position.set(bx * Math.cos(off) - bz * Math.sin(off), by - 0.04, bx * Math.sin(off) + bz * Math.cos(off));
  tree.add(b);
}
for (let i = 0; i < 30; i++) {
  const l = mesh(new THREE.SphereGeometry(0.026, 8, 6), lightMats[i % 3]);
  l.castShadow = false;
  l.position.set(...point(i / 30, 0.0));
  tree.add(l);
}

// presents
[[0.42, 0.28, '#e0312f', '#ffd23f', 0.24], [-0.05, 0.48, '#5ac8fa', '#ffffff', 0.2], [0.38, -0.2, '#ff9fc6', '#e0312f', 0.18]].forEach(([px, pz, box, ribbon, s]) => {
  const g = new THREE.Group();
  const b = rbox(s, s * 0.85, s, 0.02, box); b.position.y = s * 0.425;
  const r1 = rbox(s + 0.01, s * 0.85 + 0.01, s * 0.22, 0.01, ribbon); r1.position.y = s * 0.425;
  const r2 = rbox(s * 0.22, s * 0.85 + 0.01, s + 0.01, 0.01, ribbon); r2.position.y = s * 0.425;
  const knot = mesh(new THREE.TorusGeometry(s * 0.16, s * 0.06, 6, 12), ribbon); knot.position.y = s * 0.88;
  g.add(b, r1, r2, knot);
  g.position.set(px, 0, pz); g.rotation.y = px * 2;
  tree.add(g);
});

// ---------------------------------------------------------------------------
// The songs: [midi note, beats]. Old public-domain carols, made with the shared sound helper.
// ---------------------------------------------------------------------------
const E4 = 64, F4 = 65, Fs4 = 66, G4 = 67, A4 = 69, B4 = 71, C5 = 72, D5 = 74, E5 = 76, F5 = 77, G5 = 79;
const SONGS = [
  { // Jingle Bells (the chorus), with sleigh bells
    beat: 0.27, sleigh: true,
    notes: [
      [E5, 1], [E5, 1], [E5, 2], [E5, 1], [E5, 1], [E5, 2], [E5, 1], [G5, 1], [C5, 1.5], [D5, 0.5], [E5, 4],
      [F5, 1], [F5, 1], [F5, 1.5], [F5, 0.5], [F5, 1], [E5, 1], [E5, 1], [E5, 0.5], [E5, 0.5],
      [E5, 1], [D5, 1], [D5, 1], [E5, 1], [D5, 2], [G5, 2],
      [E5, 1], [E5, 1], [E5, 2], [E5, 1], [E5, 1], [E5, 2], [E5, 1], [G5, 1], [C5, 1.5], [D5, 0.5], [E5, 4],
      [F5, 1], [F5, 1], [F5, 1.5], [F5, 0.5], [F5, 1], [E5, 1], [E5, 1], [E5, 0.5], [E5, 0.5],
      [G5, 1], [G5, 1], [F5, 1], [D5, 1], [C5, 4],
    ],
  },
  { // We Wish You a Merry Christmas
    beat: 0.33,
    notes: [
      [G4, 1], [C5, 1], [C5, 0.5], [D5, 0.5], [C5, 0.5], [B4, 0.5], [A4, 1], [A4, 1],
      [A4, 1], [D5, 1], [D5, 0.5], [E5, 0.5], [D5, 0.5], [C5, 0.5], [B4, 1], [G4, 1],
      [G4, 1], [E5, 1], [E5, 0.5], [F5, 0.5], [E5, 0.5], [D5, 0.5], [C5, 1], [A4, 1],
      [G4, 0.5], [G4, 0.5], [A4, 1], [D5, 1], [B4, 1], [C5, 3],
    ],
  },
  { // Deck the Halls
    beat: 0.3,
    notes: [
      [D5, 1.5], [C5, 0.5], [B4, 1], [A4, 1], [G4, 1], [A4, 1], [B4, 1], [G4, 1],
      [A4, 0.5], [B4, 0.5], [C5, 0.5], [A4, 0.5], [B4, 1.5], [A4, 0.5], [G4, 1], [Fs4, 1], [G4, 2],
      [D5, 1.5], [C5, 0.5], [B4, 1], [A4, 1], [G4, 1], [A4, 1], [B4, 1], [G4, 1],
      [A4, 0.5], [B4, 0.5], [C5, 0.5], [A4, 0.5], [B4, 1.5], [A4, 0.5], [G4, 1], [Fs4, 1], [G4, 3],
    ],
  },
];
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
// a music-box note: a soft triangle with a bell-like shimmer an octave (and a bit) above
function note(ctx, out, t, m, len) {
  const f = hz(m);
  tone(ctx, out, t, { freq: f, type: 'triangle', gain: 0.16, attack: 0.008, hold: Math.min(0.12, len * 0.4), decay: len * 0.9 + 0.15 });
  tone(ctx, out, t, { freq: f * 2, type: 'sine', gain: 0.05, decay: 0.5 });
  tone(ctx, out, t, { freq: f * 4.01, type: 'sine', gain: 0.015, decay: 0.2 });
}
function sleighBells(ctx, out, t) {
  noise(ctx, out, t, { gain: 0.05, attack: 0.002, decay: 0.09, filter: { type: 'highpass', freq: 6500, q: 0.7 } });
  noise(ctx, out, t + 0.04, { gain: 0.03, attack: 0.002, decay: 0.07, filter: { type: 'highpass', freq: 8000, q: 0.7 } });
}

let songIndex = 0;
let timers = [];
let onsets = []; // [ms, midi] for each note, so the lights can flash along
let songEnd = 0;
function stopSong() { timers.forEach(clearTimeout); timers = []; onsets = []; songEnd = 0; }
/** Play the next song. Notes are handed to sfx() a bar at a time, so the mute button stops it straight away. */
function playSong() {
  stopSong();
  const song = SONGS[songIndex];
  songIndex = (songIndex + 1) % SONGS.length;
  const start = performance.now() + 50;
  let beat = 0;
  const bars = [];
  song.notes.forEach(([m, len]) => {
    const bar = Math.floor(beat / 4);
    (bars[bar] = bars[bar] || []).push([beat, m, len]);
    onsets.push([start + beat * song.beat * 1000, m]);
    beat += len;
  });
  songEnd = start + beat * song.beat * 1000;
  bars.forEach((list, bar) => {
    const barMs = bar * 4 * song.beat * 1000;
    timers.push(setTimeout(() => {
      sfx((ctx, out, t0) => {
        list.forEach(([b, m, len]) => note(ctx, out, t0 + (b - bar * 4) * song.beat, m, len * song.beat));
        if (song.sleigh) for (let k = 0; k < 4; k++) sleighBells(ctx, out, t0 + k * song.beat);
      }, { delay: 0.04 });
    }, Math.max(0, barMs - 40)));
  });
}

// music notes that float up from the tree while it plays
const noteTex = canvasTex([128, 128], (g) => {
  g.lineWidth = 10; g.strokeStyle = '#ffffff'; g.fillStyle = '#ff5f98'; g.lineJoin = 'round';
  g.beginPath(); g.ellipse(46, 96, 22, 16, -0.4, 0, Math.PI * 2); g.stroke(); g.fill();
  g.fillRect(60, 22, 10, 74);
  g.beginPath(); g.moveTo(60, 22); g.quadraticCurveTo(100, 30, 96, 66); g.quadraticCurveTo(90, 44, 66, 44); g.fill();
});
const floaters = [0, 1, 2].map(() => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: noteTex, transparent: true, depthWrite: false }));
  s.visible = false; s.renderOrder = 9;
  tree.add(s);
  return s;
});

onTick((dt, elapsed) => {
  if (songEnd && !girl.visible) stopSong(); // she's gone out of the front door: the song stays at home
  const now = performance.now();
  const playing = now < songEnd;
  let lit = -1;
  if (playing) for (let i = 0; i < onsets.length && onsets[i][0] <= now; i++) lit = i;
  lightMats.forEach((m, i) => {
    if (playing && lit >= 0) {
      // the colour that matches the note lights up bright, then fades until the next note
      const since = (now - onsets[lit][0]) / 1000;
      m.emissiveIntensity = (onsets[lit][1] % 3 === i ? 1.8 : 0.35) * Math.max(0.5, 1 - since * 1.5);
    } else {
      m.emissiveIntensity = 0.35 + 0.75 * (0.5 + 0.5 * Math.sin(elapsed * 2.6 + i * 2.1));
    }
  });
  star.rotation.y = playing ? star.rotation.y + dt * 4 : star.rotation.y * Math.max(0, 1 - dt * 6);
  starMat.emissiveIntensity = playing ? 1.4 : 0.8;
  floaters.forEach((s, i) => {
    const k = (elapsed * 0.5 + i / 3) % 1;
    s.visible = playing;
    s.position.set(0.45 + Math.sin(k * 6 + i * 2) * 0.2, 1.5 + k * 1.0, 0.3 + i * 0.12);
    s.scale.setScalar(0.24 + k * 0.1);
    s.material.opacity = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85;
  });
});

// the "tap me" bubble: a little tree with a music note
const badge = makeBadge((g) => {
  g.fillStyle = '#2f9e5b';
  g.beginPath(); g.moveTo(-18, -66); g.lineTo(-62, 40); g.lineTo(26, 40); g.closePath(); g.fill();
  g.fillStyle = '#8a5a3b'; g.fillRect(-26, 40, 16, 18);
  g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(-18, -66, 12, 0, Math.PI * 2); g.fill();
  [['#e0312f', -24, -20], ['#5ac8fa', -6, 8], ['#ff74a6', -36, 22], ['#ffd23f', 4, 30]].forEach(([c, x, y]) => {
    g.fillStyle = c; g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill();
  });
  g.fillStyle = '#ff5f98';
  g.beginPath(); g.ellipse(46, 30, 15, 11, -0.4, 0, Math.PI * 2); g.fill();
  g.fillRect(55, -40, 8, 70);
  g.beginPath(); g.moveTo(55, -40); g.quadraticCurveTo(84, -34, 80, -8); g.quadraticCurveTo(76, -22, 60, -22); g.fill();
});

/** Put the tree in a room at (x, z). She stands in front of it, on its +x side, to play it. */
export function placeChristmasTree(parent, x, z) {
  tree.position.set(x, 0, z);
  parent.add(tree);
  addObstacle([x - 0.65, x + 0.6, z - 0.6, z + 0.65]); // tree and presents

  const spot = new THREE.Vector3(x + 0.95, 0, z + 0.1);
  const badgeY = 2.45;
  badge.position.set(x, badgeY, z);
  parent.add(badge);

  registerStation({
    id: 'christmas-tree',
    spot,
    face: -Math.PI / 2,
    targets: [tree],
    badge, badgeY, phase: 0.3,
    async arrive() {
      playSong();
      burst(new THREE.Vector3(x, 1.9, z), 24);
      await twirl();
    },
  });
}

// for automated tests
window.__milasTree = {
  get playing() { return performance.now() < songEnd; },
  get nextSong() { return songIndex; },
  stop: stopSong,
};
