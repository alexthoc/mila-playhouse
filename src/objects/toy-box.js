// The toy box under the bedroom window. She walks over, the lid opens, and the panel shows the toys she bought at
// the mall: tap one to carry it in her right hand, or the empty hand to carry nothing. The pink ball is always
// there: she takes it out, bounces it and puts it back. Stands with its back against a wall, facing +z.
import * as THREE from 'three';
import { mesh, rbox, canvasTex, starPath } from '../core/helpers.js';
import { tween, angleLerp } from '../core/tween.js';
import { camera, controls, flyCamera } from '../core/engine.js';
import { onTick, onLateTick } from '../core/loop.js';
import { game } from '../core/state.js';
import { sfx, tone } from '../core/sound.js';
import { burst } from '../core/sparkles.js';
import { registerStation, closeStation } from '../core/stations.js';
import { addFootprint } from '../nav/nav.js';
import { girl, body, arms, hop, turnTo } from '../girl/girl.js';
import { model, bones, rest } from '../girl/model.js';
import { ui, registerPanel, closePanel } from '../ui/panel.js';
import { makeBadge, tapArea, floatSmiley } from './props.js';
import { carry, carried, myToys } from './carry.js';
import { DOLLS } from './dolls.js';
import { RUMI_SWORD, rumiSwordModel } from './rumi-sword.js';

const box = new THREE.Group();
const crate = rbox(0.75, 0.42, 0.5, 0.06, '#ffd23f'); crate.position.y = 0.21;
const inside = rbox(0.63, 0.02, 0.38, 0.01, '#a8741a'); inside.position.y = 0.415;
// the lid hangs on a hinge along the back edge
const lid = new THREE.Group();
lid.position.set(0, 0.43, -0.25);
const lidTop = rbox(0.8, 0.08, 0.55, 0.04, '#ffb800'); lidTop.position.set(0, 0.02, 0.25);
lid.add(lidTop);
const block1 = rbox(0.16, 0.16, 0.16, 0.03, '#5ac8fa'); block1.position.set(-0.55, 0.08, 0.15); block1.rotation.y = 0.4;
const block2 = rbox(0.16, 0.16, 0.16, 0.03, '#9b7bff'); block2.position.set(-0.5, 0.24, 0.12); block2.rotation.y = -0.3;
box.add(crate, inside, lid, block1, block2);
// her sword waits in the box, handle up, while she isn't carrying it
const sword = rumiSwordModel();
sword.position.set(-0.06, 0.56, -0.02);
sword.rotation.z = Math.PI - 0.6;
sword.visible = false;
box.add(sword);
// so do her dolls, standing at the back
const dolls = {}, DOLL_AT = [[-0.22, 0.44, -0.12], [0.04, 0.44, -0.14]];

// ---------------------------------------------------------------------------
// The pink ball: free, always in the box
// ---------------------------------------------------------------------------
const BALL_R = 0.12;
const ballTex = canvasTex([128, 64], (g, w, h) => {
  g.fillStyle = '#ff74a6'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffc2dc'; g.fillRect(0, h * 0.4, w, h * 0.2);
  g.fillStyle = '#ffffff'; [16, 48, 80, 112].forEach((x) => starPath(g, x, h / 2, 8));
});
const ball = mesh(new THREE.SphereGeometry(BALL_R, 24, 18), new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.45 }));
const SLOT = new THREE.Vector3(0.2, 0.47, 0.04); // where it lies in the box
ball.position.copy(SLOT);
ball.visible = false;
box.add(ball);
const boing = (ctx, out, t) => tone(ctx, out, t, { freq: 170, to: 420, type: 'triangle', gain: 0.2, decay: 0.2 });

// Her right hand reaches out over the ball, palm down, and pats it (laid over her pose each frame).
const HAND_AT = new THREE.Vector3(-0.2, 0.64, 0.27); // where her hand is, in body units
const PAT = 0.1;                                     // how far it pushes down after the ball
const PALM = 0.018;                                  // from the middle of her hand to the skin of her palm
let reach = 0, pat = 0;
let up = null; // the ball under her hand: 0 on the floor .. 1 against her palm, null when it's somewhere else
const arm = arms[0];
onTick(() => {
  if (reach <= 0) return;
  arm.pivot.rotation.x += (-1.25 - arm.pivot.rotation.x) * reach; // her hand is busy (carry.js)
  arm.reach.at.copy(HAND_AT);
  arm.reach.at.y -= pat * PAT;
});
/** How far her hand is out: 0 beside her .. 1 over the ball. */
function setReach(k) { reach = arm.reach.amount = k; }

const quatOf = (o) => o.getWorldQuaternion(new THREE.Quaternion());
const posOf = (o) => o.getWorldPosition(new THREE.Vector3());
/** Roll her arm so her palm faces the floor and her fingers point forwards. Half of the roll is in her forearm, or her wrist would look wrung out. */
function palmDown() {
  const { RightForeArm: fore, RightHand: hand } = bones;
  const bodyQ = quatOf(model), handQ = quatOf(hand), foreQ = quatOf(fore);
  const flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(pat * 0.35, Math.PI / 2, 0)); // she was modelled with her arms out sideways, palms down
  const goal = bodyQ.multiply(flat).multiply(rest.RightHand.quat);
  const along = posOf(hand).sub(posOf(fore)).normalize();
  const turn = goal.clone().multiply(handQ.clone().invert());
  const roll = 2 * Math.atan2(along.dot(new THREE.Vector3(turn.x, turn.y, turn.z)), turn.w);
  const half = Math.atan2(Math.sin(roll), Math.cos(roll)) * 0.5 * reach;
  foreQ.premultiply(new THREE.Quaternion().setFromAxisAngle(along, half));
  fore.quaternion.copy(quatOf(fore.parent).invert().multiply(foreQ));
  hand.quaternion.copy(quatOf(hand.parent).invert().multiply(handQ.slerp(goal, reach)));
}
/** Where the ball is when it touches her palm, in the box's space. */
function atPalm() {
  const p = posOf(bones.RightHand).lerp(posOf(bones.RightHandMiddle4), 0.45);
  p.y -= PALM + BALL_R;
  return box.worldToLocal(p);
}
// after her pose, so the ball follows where her hand really is
onLateTick(() => {
  if (reach > 0) palmDown();
  if (up === null) return;
  ball.position.copy(atPalm());
  ball.position.y = THREE.MathUtils.lerp(BALL_R, ball.position.y, up);
});
/** Fly the ball in an arc between two places (functions, because her hand moves). */
const toss = (from, to) => tween(0.55, (k) => {
  ball.position.lerpVectors(from(), to(), k);
  ball.position.y += Math.sin(k * Math.PI) * 0.1; // low, so it comes and goes under her palm
}, (t) => t);

const BOUNCES = 6;
let playing = false;
async function playBall() {
  if (playing || game.state !== 'panel') return;
  playing = true;
  closePanel();
  // the whole of her in view, down to the floor where the ball bounces
  const look = girl.position.clone().add(new THREE.Vector3(0, 1.0, 0));
  const away = camera.position.clone().sub(controls.target);
  flyCamera(look.clone().addScaledVector(away.normalize(), Math.max(4.6, away.length() * 1.3)), look, 0.6, false);
  await turnTo(Math.PI); // to the box, to take it out
  tween(0.4, setReach);
  await toss(() => SLOT, atPalm);
  up = 1;
  const from = girl.rotation.y;
  const turn = Math.atan2(camera.position.x - girl.position.x, camera.position.z - girl.position.z);
  await tween(0.45, (k) => { girl.rotation.y = angleLerp(from, turn, k); });
  let hit = -1;
  await tween(BOUNCES * 0.55, (k) => {
    const n = Math.min(k * BOUNCES, BOUNCES - 1e-6), t = n % 1; // t: hand (0), floor (0.5), hand (1)
    const high = Math.abs(2 * t - 1);
    up = 1 - (1 - high) ** 2; // slow at her hand, fast at the floor
    ball.rotation.x = k * 9;
    pat = 1 - up;
    body.position.y = up * 0.03;
    if (t >= 0.5 && Math.floor(n) > hit) { hit = Math.floor(n); sfx(boing); }
  }, (t) => t);
  pat = 0;
  const back = girl.rotation.y;
  await tween(0.45, (k) => { girl.rotation.y = angleLerp(back, Math.PI, k); });
  up = null;
  const letGo = ball.position.clone();
  tween(0.5, (k) => setReach(1 - k));
  await toss(() => letGo, () => SLOT);
  ball.rotation.x = 0;
  burst(box.localToWorld(SLOT.clone()), 16);
  await turnTo(turn);
  hop();
  await floatSmiley();
  playing = false;
  await closeStation(); // a happy twirl, and the lid shuts
}

let open = 0;
function setLid(k) { open = k; lid.rotation.x = -1.6 * k; showToys(); ball.visible = playing || open > 0.3; }
const inBox = (id) => open > 0.3 && carried() !== id && myToys().some((t) => t.id === id);
function showToys() {
  sword.visible = inBox(RUMI_SWORD.id);
  DOLLS.forEach(({ id, model: make }, i) => {
    const here = inBox(id);
    if (here && !dolls[id]) { // made the first time she sees it there
      const d = dolls[id] = make();
      d.position.set(...DOLL_AT[i]);
      d.rotation.set(-0.15, 0, [0.12, -0.06][i]);
      box.add(d);
    }
    if (dolls[id]) dolls[id].visible = here;
  });
}

// an open, empty hand with a red no-entry sign: carry nothing
const EMPTY_HAND = `<svg viewBox="0 0 100 100"><g fill="#f6c9a6" stroke="#dda27c" stroke-width="2.5" stroke-linejoin="round"><path d="M24 50 L10 36 Q5 30 10 26 Q15 22 20 27 L32 39 V16 Q32 9 38 9 Q44 9 44 16 V10 Q44 3 50 3 Q56 3 56 10 V16 Q56 10 62 10 Q68 10 68 17 V25 Q68 19 73.5 19 Q79 19 79 26 V56 Q79 86 52 86 Q36 86 30 68 Z"/><path d="M44 16 V38 M56 14 V38 M68 24 V40" fill="none" stroke-linecap="round"/></g>
  <circle cx="72" cy="72" r="26" fill="#fff"/><circle cx="72" cy="72" r="23" fill="#e8283c"/><rect x="57" y="67" width="30" height="10" rx="2.5" fill="#fff"/></svg>`;
const BALL = {
  id: 'ball', name: 'Pink ball', color: '#ff9ec4', play: playBall,
  svg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#ff74a6"/><path d="M11 42 Q50 62 89 42 Q91 52 88 62 Q50 82 12 62 Q9 52 11 42Z" fill="#ffc2dc"/><path d="M50 57 l3.2 6.4 7 1 -5 5 1.2 7 -6.4 -3.3 -6.4 3.3 1.2 -7 -5 -5 7 -1z" fill="#fff"/><path d="M24 34 Q31 20 45 17" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".85"/></svg>`,
};
const NOTHING = { id: null, name: 'Nothing', color: '#e9dcfb', svg: EMPTY_HAND };

function render() {
  ui.tabs.innerHTML = '';
  ui.grid.innerHTML = '';
  [NOTHING, BALL, ...myToys()].forEach((t) => {
    const b = document.createElement('button');
    b.className = 'item' + (carried() === t.id ? ' selected' : '');
    b.dataset.item = t.id || 'nothing';
    b.setAttribute('aria-label', t.name);
    b.style.setProperty('--c', t.color);
    b.innerHTML = `<div class="art">${t.svg}</div><div class="tick">✓</div>`;
    b.addEventListener('click', () => {
      if (t.play) { t.play(); return; }
      if (carried() === t.id) return;
      carry(t.id);
      showToys();
      render();
      hop();
    });
    ui.grid.appendChild(b);
  });
}
registerPanel('toybox', { title: 'My Toys', className: 'toybox', render });

const badge = makeBadge((g) => {
  // a yellow toy box with a ball, a star and a block peeking out
  g.fillStyle = '#ff6b8b'; g.beginPath(); g.arc(-26, -14, 24, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#5ac8fa'; g.fillRect(18, -34, 34, 40);
  g.fillStyle = '#ff74a6'; starPath(g, 2, -40, 26);
  g.fillStyle = '#ffd23f'; g.fillRect(-54, 0, 108, 56);
  g.fillStyle = '#ffb800'; g.fillRect(-60, -6, 120, 16);
  g.fillStyle = '#ffffff'; starPath(g, 0, 33, 16);
});

// half-size floor footprint for walking around it (with the blocks), relative to its position
const FOOTPRINT = { x: [-0.67, 0.42], z: [-0.25, 0.27] };

/** Put the toy box in a room with its back against the back wall at (x, z). */
export function placeToyBox(parent, x, z) {
  box.position.set(x, 0, z);
  parent.add(box);
  addFootprint(box.position, FOOTPRINT);
  const badgeY = 1.05;
  badge.position.set(x, badgeY, z + 0.1);
  parent.add(badge);
  box.add(tapArea(1.0, 0.75, 0.7));
  registerStation({
    id: 'toybox',
    spot: new THREE.Vector3(x, 0, z + 0.7),
    face: Math.PI,
    panel: 'toybox',
    frameH: 1.9,
    targetY: 0.8,
    targets: [box],
    badge, badgeY, phase: 2.1,
    async arrive() {
      await tween(0.5, setLid);
      burst(new THREE.Vector3(x, 0.6, z), 24);
    },
    leave() { tween(0.5, (k) => setLid(1 - k)); },
  });
}
