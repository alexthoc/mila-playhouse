// The bench in the school playground, with her lunchbox on it: tap it and she sits down, the lunchbox opens and she
// eats her sandwich. She stays there, swinging her feet, until the next tap.
import * as THREE from 'three';
import { mesh, rbox, canvasTex, heartPath, shade } from '../core/helpers.js';
import { flyCamera, roomView } from '../core/engine.js';
import { tween, wait } from '../core/tween.js';
import { onTick } from '../core/loop.js';
import { registerStation } from '../core/stations.js';
import { sfx, tone, noise } from '../core/sound.js';
import { addFootprint } from '../nav/nav.js';
import { legs, sitDown, standUp } from '../girl/girl.js';
import { enjoy } from './eating.js';
import { makeBadge, tapArea } from './props.js';

const SEAT_Y = 0.43, HER_X = -0.22, BOX_X = 0.38;
const SIT_Y = SEAT_Y + 0.07; // her hips, so her legs lie on the slats and not in them

/** A sandwich cut in a triangle: bread, lettuce, cheese and tomato. */
function sandwich() {
  const g = new THREE.Group();
  const layer = (size, depth, z, color) => {
    const s = new THREE.Shape();
    s.moveTo(-size, -size * 0.55); s.lineTo(size, -size * 0.55); s.lineTo(0, size * 0.75); s.closePath();
    const m = mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.004, bevelSegments: 2 }), color);
    m.position.z = z;
    g.add(m);
  };
  layer(0.082, 0.018, 0.02, '#f3d3a0'); layer(0.09, 0.004, 0.008, '#7ccf5f'); layer(0.084, 0.005, -0.004, '#ffcf3f');
  layer(0.086, 0.004, -0.016, '#ff6b57'); layer(0.082, 0.018, -0.044, '#f3d3a0');
  return g;
}

// ---- the bench: wooden slats on steel legs
const bench = new THREE.Group();
[-0.13, 0.02, 0.17].forEach((z) => { const s = rbox(1.5, 0.05, 0.12, 0.02, '#d9935a'); s.position.set(0, SEAT_Y - 0.025, z); bench.add(s); });
[0.62, 0.8].forEach((y) => { const s = rbox(1.5, 0.12, 0.05, 0.02, '#d9935a'); s.position.set(0, y, -0.24); bench.add(s); });
[-0.62, 0.62].forEach((x) => {
  const back = rbox(0.06, 0.86, 0.05, 0.02, '#66748c'); back.position.set(x, 0.43, -0.2);
  const front = rbox(0.06, SEAT_Y - 0.05, 0.05, 0.02, '#66748c'); front.position.set(x, (SEAT_Y - 0.05) / 2, 0.16);
  bench.add(back, front);
});

// ---- her lunchbox: the lid opens at the back
const lunchbox = new THREE.Group(), lid = new THREE.Group();
const W = 0.36, D = 0.24, H = 0.15;
{
  const pink = '#ff74a6', base = rbox(W, 0.03, D, 0.012, pink); base.position.y = 0.015;
  const walls = [[W, 0.02, 0, D / 2 - 0.01], [W, 0.02, 0, -D / 2 + 0.01], [0.02, D, W / 2 - 0.01, 0], [0.02, D, -W / 2 + 0.01, 0]].map(([w, d, x, z]) => { const m = rbox(w, H, d, 0.008, pink); m.position.set(x, H / 2, z); return m; });
  const heart = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.12), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex([64, 64], (g) => { g.fillStyle = '#ffffff'; heartPath(g, 32, 2, 56); }) }));
  heart.position.set(0, H / 2, D / 2 + 0.002);
  const apple = mesh(new THREE.SphereGeometry(0.05, 14, 10), '#e8443f'); apple.position.set(0.11, 0.09, 0.02);
  const juice = rbox(0.07, 0.15, 0.06, 0.01, '#6fb7ff'); juice.position.set(0.02, 0.095, -0.05);
  lid.position.set(0, H, -D / 2);
  const cover = rbox(W + 0.01, 0.045, D + 0.01, 0.018, '#ff9ec4'); cover.position.set(0, 0.022, D / 2);
  const handle = mesh(new THREE.TorusGeometry(0.055, 0.012, 8, 16, Math.PI), '#7a5cc9'); handle.position.set(0, 0.04, D / 2);
  lid.add(cover, handle);
  lunchbox.add(base, ...walls, heart, apple, juice, lid);
}
const packed = sandwich();
packed.position.set(-0.08, 0.11, 0.01);
packed.rotation.y = 0.35;
lunchbox.add(shade(packed));
lunchbox.position.set(BOX_X, SEAT_Y, 0.03);
lunchbox.rotation.y = -0.18;
bench.add(lunchbox);

// ---- a checked napkin over her lap while she eats (it also keeps her covered in short dresses)
const napkin = new THREE.Group();
{
  const over = new THREE.CatmullRomCurve3([[0.12, 0.185], [0.27, 0.2], [0.41, 0.18], [0.485, 0.095], [0.49, -0.005]].map(([z, y]) => new THREE.Vector3(0, y, z)));
  const N = 14, g = new THREE.PlaneGeometry(0.33, 1, 6, N), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const at = over.getPoint(Math.floor(i / 7) / N), side = Math.abs(p.getX(i)) / 0.165;
    p.setXYZ(i, p.getX(i), at.y - side ** 3 * 0.035, at.z);
  }
  g.computeVertexNormals();
  const cloth = canvasTex([128, 160], (c, w, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(60,125,215,.5)';
    for (let x = 0; x < w; x += 32) c.fillRect(x, 0, 16, h);
    for (let y = 0; y < h; y += 32) c.fillRect(0, y, w, 16);
  });
  napkin.add(shade(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: cloth, roughness: 0.9, side: THREE.DoubleSide }))));
  napkin.position.set(HER_X, SIT_Y, 0.03);
  napkin.visible = false;
  bench.add(napkin);
}

const badge = makeBadge((g) => {
  // a sandwich with a bite out of it
  const slice = (color, y, s) => { g.fillStyle = color; g.beginPath(); g.moveTo(-60 * s, 34 + y); g.lineTo(60 * s, 34 + y); g.lineTo(0, -48 + y); g.closePath(); g.fill(); };
  g.lineJoin = 'round';
  slice('#c98a4b', 14, 1.06); slice('#ff6b57', 8, 1.08); slice('#7ccf5f', 2, 1.12); slice('#ffcf3f', -3, 1.04);
  slice('#c98a4b', -8, 1.06); slice('#ffe6bd', -10, 0.84);
  g.fillStyle = '#ffffff'; [[58, -16], [44, -34], [62, 4]].forEach(([x, y]) => { g.beginPath(); g.arc(x - 6, y + 6, 15, 0, Math.PI * 2); g.fill(); });
});

const click = (ctx, out, t) => {
  noise(ctx, out, t, { gain: 0.2, decay: 0.03, filter: { type: 'highpass', freq: 2200 } });
  tone(ctx, out, t + 0.02, { freq: 700, to: 900, type: 'triangle', gain: 0.1, decay: 0.08 });
};

let sitting = false, eating = false, eaten = 0, swing = 0;
onTick((dt) => {
  if (!sitting) return;
  swing += dt;
  legs.forEach((l, i) => { l.pivot.rotation.x = -Math.PI / 2 + 0.1 + Math.sin(swing * 3 + i * Math.PI) * 0.07; });
});

/** Put the bench at (x, z), facing the front. */
export function placeBench(parent, x, z) {
  bench.position.set(x, 0, z);
  bench.add(tapArea(1.6, 1.05, 0.6));
  parent.add(bench);
  addFootprint(bench.position, { x: [-0.78, 0.78], z: [-0.35, 0.3] });
  const badgeY = 1.75;
  badge.position.set(x, badgeY, z);
  parent.add(badge);
  const spot = new THREE.Vector3(x + HER_X, 0, z + 0.7);
  registerStation({
    id: 'bench',
    spot, face: 0,
    stay: true,
    targets: [bench],
    badge, badgeY, phase: 3.3,
    async arrive() {
      const view = roomView();
      if (view) view.held = true; // closer, until she gets up again
      const look = new THREE.Vector3(x + 0.05, 1.05, z);
      flyCamera(look.clone().add(new THREE.Vector3(0, 0.75, 5.2)), look, 1.1, false);
      wait(0.3).then(() => { napkin.visible = true; return tween(0.3, (k) => napkin.scale.setScalar(0.2 + 0.8 * k)); });
      await sitDown(new THREE.Vector3(x + HER_X, SIT_Y, z + 0.06));
      swing = 0;
      sitting = eating = true;
      sfx(click);
      await tween(0.5, (k) => { lid.rotation.x = -1.9 * k; });
      await wait(0.35);
      packed.visible = false;
      await enjoy(sandwich(), { seated: true });
      eaten++;
      eating = false;
    },
    async leave() {
      sitting = false;
      tween(0.4, (k) => { lid.rotation.x = -1.9 * (1 - k); }).then(() => { packed.visible = true; sfx(click); });
      wait(0.2).then(() => { napkin.visible = false; });
      await standUp(spot);
    },
  });
}

// hook for automated tests
window.__milasBench = { get sitting() { return sitting; }, get eating() { return eating; }, get eaten() { return eaten; } };
