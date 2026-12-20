// The TV on the wall. It's off until she sits on the couch (objects/couch.js turns it on with setTV),
// then it plays a little cartoon: a bunny hopping over the hills under a smiling sun.
import * as THREE from 'three';
import { rbox, mesh, heartPath, starPath } from '../core/helpers.js';
import { onTick } from '../core/loop.js';
import { loopSound, tone, noise } from '../core/sound.js';

const TV_W = 1.5, TV_H = 0.88;
export const tv = new THREE.Group();
const bezel = rbox(TV_W, TV_H, 0.07, 0.04, '#5b4b80'); bezel.position.z = 0.035;
tv.add(bezel);
const light = mesh(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshBasicMaterial({ color: '#7a6a9a' }));
light.position.set(TV_W / 2 - 0.1, -TV_H / 2 + 0.035, 0.075);
tv.add(light);

// the picture: drawn on a small canvas, redrawn about 15 times a second while it's on
const cv = document.createElement('canvas');
cv.width = 256; cv.height = 144;
const g = cv.getContext('2d');
const screenTex = new THREE.CanvasTexture(cv);
screenTex.colorSpace = THREE.SRGBColorSpace;
const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false });
const screen = new THREE.Mesh(new THREE.PlaneGeometry(TV_W - 0.1, TV_H - 0.1), screenMat);
screen.position.z = 0.072;
tv.add(screen);

function drawOff() {
  const grd = g.createLinearGradient(0, 0, 256, 144);
  grd.addColorStop(0, '#2c2540'); grd.addColorStop(1, '#17131f');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 144);
  g.fillStyle = 'rgba(255,255,255,0.08)';
  g.beginPath(); g.moveTo(30, 0); g.lineTo(90, 0); g.lineTo(40, 144); g.lineTo(-20, 144); g.fill();
  screenTex.needsUpdate = true;
}
function drawShow(t, fadeIn) {
  // sky and sun
  const sky = g.createLinearGradient(0, 0, 0, 144);
  sky.addColorStop(0, '#7cc4ff'); sky.addColorStop(1, '#e3f4ff');
  g.fillStyle = sky; g.fillRect(0, 0, 256, 144);
  g.save(); g.translate(210, 30); g.rotate(t * 0.4);
  g.fillStyle = '#ffd23f';
  for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.fillRect(-3, 20, 6, 9); }
  g.restore();
  g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(210, 30, 17, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#5a3d2b';
  g.beginPath(); g.arc(204, 27, 2, 0, Math.PI * 2); g.arc(216, 27, 2, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#5a3d2b'; g.lineWidth = 2;
  g.beginPath(); g.arc(210, 31, 7, 0.2, Math.PI - 0.2); g.stroke();
  // clouds drifting
  g.fillStyle = '#ffffff';
  [[0, 28, 1], [130, 18, 0.8]].forEach(([o, y, s]) => {
    const x = ((o + t * 14) % 320) - 40;
    g.beginPath(); g.arc(x, y, 11 * s, 0, Math.PI * 2); g.arc(x + 14 * s, y - 5 * s, 14 * s, 0, Math.PI * 2); g.arc(x + 29 * s, y, 11 * s, 0, Math.PI * 2); g.fill();
  });
  // rolling hills
  g.fillStyle = '#9fdc8a';
  g.beginPath(); g.moveTo(0, 144);
  for (let x = 0; x <= 256; x += 8) g.lineTo(x, 108 + Math.sin(x * 0.03 + t * 0.6) * 8);
  g.lineTo(256, 144); g.fill();
  g.fillStyle = '#7ccf70';
  g.beginPath(); g.moveTo(0, 144);
  for (let x = 0; x <= 256; x += 8) g.lineTo(x, 122 + Math.sin(x * 0.05 - t * 0.9) * 6);
  g.lineTo(256, 144); g.fill();
  // flowers
  [[30, '#ff74a6'], [95, '#ffd23f'], [160, '#b48be8'], [225, '#ff74a6']].forEach(([fx, c]) => {
    const x = ((fx - t * 20) % 280 + 280) % 280 - 12;
    g.fillStyle = c; g.beginPath(); g.arc(x, 128, 4, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff6a8'; g.beginPath(); g.arc(x, 128, 1.6, 0, Math.PI * 2); g.fill();
  });
  // the bunny hops on the spot while the world scrolls by
  const hopK = Math.abs(Math.sin(t * 3.2));
  const bx = 108, by = 112 - hopK * 26;
  g.fillStyle = 'rgba(60,90,50,0.25)';
  g.beginPath(); g.ellipse(bx, 120, 16 - hopK * 6, 4, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff';
  g.beginPath(); g.ellipse(bx, by, 17, 13, 0, 0, Math.PI * 2); g.fill(); // body
  g.beginPath(); g.arc(bx + 15, by - 12, 10, 0, Math.PI * 2); g.fill(); // head
  g.beginPath(); g.ellipse(bx + 11, by - 30, 4, 11, -0.2, 0, Math.PI * 2); g.fill(); // ears
  g.beginPath(); g.ellipse(bx + 19, by - 31, 4, 11, 0.25, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffc2dc';
  g.beginPath(); g.ellipse(bx + 11, by - 29, 2, 7, -0.2, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(bx + 19, by - 30, 2, 7, 0.25, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(bx + 23, by - 10, 2.5, 0, Math.PI * 2); g.fill(); // nose
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(bx - 17, by - 2, 5, 0, Math.PI * 2); g.fill(); // tail
  g.fillStyle = '#2a1a22'; g.beginPath(); g.arc(bx + 18, by - 14, 1.8, 0, Math.PI * 2); g.fill(); // eye
  // hearts and stars float up
  for (let i = 0; i < 4; i++) {
    const k = (t * 0.35 + i * 0.25) % 1;
    g.globalAlpha = 1 - k;
    g.fillStyle = i % 2 ? '#ff74a6' : '#ffd23f';
    const x = 40 + i * 52 + Math.sin(t * 2 + i) * 6, y = 100 - k * 90;
    if (i % 2) heartPath(g, x, y, 12); else starPath(g, x, y, 6);
    g.globalAlpha = 1;
  }
  // switching on: a white flash that fades
  if (fadeIn < 1) { g.fillStyle = `rgba(255,255,255,${1 - fadeIn})`; g.fillRect(0, 0, 256, 144); }
  screenTex.needsUpdate = true;
}
drawOff();

// TV sounds: cartoon voices chattering, little jingles and the odd boing, picked at random
const NOTES = [523, 587, 659, 784, 880, 1047];
const rnd = (a, b) => a + Math.random() * (b - a);
function tvBit(ctx, out, t) {
  const r = Math.random();
  if (r < 0.6) {
    // a cartoon voice saying a few "words"
    const voice = [190, 260, 340][Math.floor(Math.random() * 3)];
    const n = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      const f = voice * rnd(0.85, 1.35);
      tone(ctx, out, t + i * 0.14, {
        freq: f, to: f * rnd(0.75, 1.3), type: 'sawtooth', gain: 0.07, attack: 0.02, hold: 0.04, decay: 0.07,
        filter: { type: 'bandpass', freq: rnd(800, 1700), q: 2.5 },
      });
    }
  } else if (r < 0.85) {
    // a little tune
    let at = t;
    for (let i = 0; i < 3 + Math.floor(Math.random() * 3); i++) {
      tone(ctx, out, at, { freq: NOTES[Math.floor(Math.random() * NOTES.length)], type: 'triangle', gain: 0.07, decay: 0.22 });
      at += 0.13;
    }
  } else if (r < 0.93) {
    tone(ctx, out, t, { freq: 180, to: 720, type: 'sine', gain: 0.09, attack: 0.01, decay: 0.35 }); // boing!
  } else {
    noise(ctx, out, t, { gain: 0.06, attack: 0.12, decay: 0.3, filter: { type: 'bandpass', freq: 400, q: 1 }, to: 2500 }); // whoosh
  }
}
let stopSound = null;

let on = false, onAt = 0, lastDraw = -1, now = 0;
/** Turn the TV on or off. */
export function setTV(v) {
  on = v;
  onAt = now;
  light.material.color.set(v ? '#7dffb0' : '#7a6a9a');
  if (!v) drawOff();
  if (stopSound) { stopSound(); stopSound = null; }
  if (v) stopSound = loopSound(() => rnd(0.5, 1.3), tvBit);
}
onTick((dt, elapsed) => {
  now = elapsed;
  if (!on || elapsed - lastDraw < 1 / 15) return;
  lastDraw = elapsed;
  drawShow(elapsed - onAt, Math.min(1, (elapsed - onAt) / 0.4));
});

/** Hang the TV on a wall at (x, z) with its middle y high. rotY: the way it faces (Math.PI / 2 = on the left wall). */
export function placeTV(parent, x, y, z, rotY) {
  tv.position.set(x, y, z);
  tv.rotation.y = rotY;
  parent.add(tv);
}
