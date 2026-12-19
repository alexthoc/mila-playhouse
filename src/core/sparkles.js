// Sparkle bursts: burst(position, count) for little celebrations.
import * as THREE from 'three';
import { world } from './engine.js';
import { canvasTex, starPath } from './helpers.js';
import { onTick } from './loop.js';

const sparkleTex = canvasTex([64, 64], (g, w) => {
  g.fillStyle = '#ffffff';
  starPath(g, w / 2, w / 2, 28);
});
const sparkles = [];
const sparkleCols = ['#ffd23f', '#ff9ec4', '#b8f0ff', '#ffffff', '#d6c2ff'];
export function burst(center, count = 26) {
  for (let i = 0; i < count; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkleTex, color: sparkleCols[i % sparkleCols.length], transparent: true, depthWrite: false }));
    const a = Math.random() * Math.PI * 2;
    const up = 0.6 + Math.random() * 1.6;
    s.position.copy(center).add(new THREE.Vector3(Math.cos(a) * 0.15, Math.random() * 0.9, Math.sin(a) * 0.15));
    s.userData = { v: new THREE.Vector3(Math.cos(a) * (0.6 + Math.random()), up, Math.sin(a) * (0.6 + Math.random())), life: 0, max: 0.7 + Math.random() * 0.5, size: 0.08 + Math.random() * 0.08 };
    s.scale.setScalar(s.userData.size);
    world.add(s);
    sparkles.push(s);
  }
}
function updateSparkles(dt) {
  for (let i = sparkles.length - 1; i >= 0; i--) {
    const s = sparkles[i];
    const u = s.userData;
    u.life += dt;
    u.v.y -= 1.6 * dt;
    s.position.addScaledVector(u.v, dt);
    u.v.multiplyScalar(0.96);
    const k = u.life / u.max;
    s.material.opacity = 1 - k;
    s.material.rotation += dt * 3;
    s.scale.setScalar(u.size * (1 + Math.sin(k * Math.PI) * 0.6));
    if (u.life >= u.max) { world.remove(s); s.material.dispose(); sparkles.splice(i, 1); }
  }
}
onTick(updateSparkles);
