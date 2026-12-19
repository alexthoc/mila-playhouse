// Little hearts that float up and fade out, for a happy dog.
import * as THREE from 'three';
import { canvasTex, heartPath } from '../core/helpers.js';
import { world } from '../core/engine.js';
import { tween, wait } from '../core/tween.js';

const heartTex = canvasTex([128, 128], (g, w) => {
  g.fillStyle = '#ffffff';
  heartPath(g, w / 2, 10, 112); // white outline
  g.fillStyle = '#ff5c9a';
  heartPath(g, w / 2, 22, 86);
});

/** A few hearts rising from a world point (over a dog's head). */
export async function floatHearts(at, count = 5) {
  for (let i = 0; i < count; i++) {
    const m = new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false });
    const s = new THREE.Sprite(m);
    s.renderOrder = 9;
    world.add(s);
    const x0 = at.x + (Math.random() - 0.5) * 0.25, z0 = at.z + (Math.random() - 0.5) * 0.25;
    const sway = Math.random() * Math.PI * 2;
    const size = 0.14 + Math.random() * 0.07;
    tween(1.6, (k) => {
      s.position.set(x0 + Math.sin(sway + k * 6) * 0.05, at.y + k * 0.55, z0);
      s.scale.setScalar(size * Math.min(1, k * 5));
      m.opacity = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
    }, (t) => t).then(() => { world.remove(s); m.dispose(); });
    await wait(0.22);
  }
}
