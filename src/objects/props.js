// Shared pieces for things she can use: the floating "tap me" bubble, the glow ring on the floor,
// and the green smiley that says "well done!".
import * as THREE from 'three';
import { canvasTex } from '../core/helpers.js';
import { world } from '../core/engine.js';
import { tween } from '../core/tween.js';
import { girl } from '../girl/girl.js';
import { sfx, tone } from '../core/sound.js';
import { cheerUp } from '../core/mood.js';

const glowTex = canvasTex([128, 128], (g, w) => {
  const grd = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  grd.addColorStop(0, 'rgba(255,210,240,0.9)');
  grd.addColorStop(0.6, 'rgba(255,150,210,0.35)');
  grd.addColorStop(1, 'rgba(255,150,210,0)');
  g.fillStyle = grd; g.fillRect(0, 0, w, w);
});
// floating "tap me" bubbles above things you can use
export function makeBadge(drawIcon) {
  const tex = canvasTex([256, 256], (g, w) => {
    g.fillStyle = 'rgba(255,255,255,0.97)';
    g.beginPath(); g.arc(w / 2, w / 2 - 10, 100, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(w / 2 - 30, w / 2 + 80); g.lineTo(w / 2, w / 2 + 120); g.lineTo(w / 2 + 30, w / 2 + 80); g.fill();
    g.strokeStyle = '#ff74a6'; g.lineWidth = 12;
    g.beginPath(); g.arc(w / 2, w / 2 - 10, 92, 0, Math.PI * 2); g.stroke();
    g.translate(w / 2, w / 2 - 10);
    drawIcon(g);
  });
  const b = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  b.scale.set(0.75, 0.75, 1);
  b.renderOrder = 10;
  return b;
}
export function makeGlow(parent, x, z) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.02, z);
  parent.add(m);
  return m;
}

const smileyTex = canvasTex([128, 128], (g, w) => {
  const c = w / 2;
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(c, c, 60, 0, Math.PI * 2); g.fill(); // white outline
  g.fillStyle = '#4fc86a'; g.beginPath(); g.arc(c, c, 50, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(c - 18, c - 24, 14, 8, -0.6, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#1f5a2c';
  g.beginPath(); g.ellipse(c - 17, c - 10, 6, 9, 0, 0, Math.PI * 2); g.ellipse(c + 17, c - 10, 6, 9, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#1f5a2c'; g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath(); g.arc(c, c + 4, 26, 0.25, Math.PI - 0.25); g.stroke();
  g.fillStyle = 'rgba(255,120,150,0.6)';
  g.beginPath(); g.arc(c - 34, c + 12, 7, 0, Math.PI * 2); g.arc(c + 34, c + 12, 7, 0, Math.PI * 2); g.fill();
});
/** The "well done!" tinkle: a little rising bell chime. It plays with the smiley. */
export function tinkle(ctx, out, t) {
  [1047, 1319, 1568, 2093].forEach((f, i) => {
    tone(ctx, out, t + i * 0.09, { freq: f, gain: 0.16, decay: 0.8 });
    tone(ctx, out, t + i * 0.09, { freq: f * 2.76, gain: 0.03, decay: 0.25 }); // the bell's shimmer
  });
}

/**
 * The "well done!" sign: a green smiley pops up over her head, rises and fades.
 * Use it at the end of anything good she does (eating, brushing teeth, a bath...).
 */
export function floatSmiley() {
  sfx(tinkle);
  cheerUp(); // the smiley is the 'well done' moment: it lifts her mood bar
  const m = new THREE.SpriteMaterial({ map: smileyTex, transparent: true, depthWrite: false });
  const s = new THREE.Sprite(m);
  s.renderOrder = 9;
  world.add(s);
  const at = girl.position.clone();
  return tween(2.0, (k) => {
    const pop = k < 0.15 ? k / 0.15 : 1;
    s.position.set(at.x + Math.sin(k * 7) * 0.03, at.y + 1.75 + k * 0.5, at.z);
    s.scale.setScalar(0.3 * pop * (k < 0.15 ? 1 + Math.sin(pop * Math.PI) * 0.25 : 1));
    m.opacity = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
  }, (t) => t).then(() => { world.remove(s); m.dispose(); });
}
