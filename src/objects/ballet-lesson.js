// The ballet teacher (Mom's 3D model with a brown bun and a lilac dress). Tap her: Mila goes to her place in the middle, the
// teacher waves her on, and Mila dances to a bit of piano music, with the class. Every time it's the next of the
// three dances (rooms/ballet/steps.js), and at the end comes the green smiley.
import * as THREE from 'three';
import { flyCamera, flyHome } from '../core/engine.js';
import { onTick, onLateTick } from '../core/loop.js';
import { sfx, tone } from '../core/sound.js';
import { burst } from '../core/sparkles.js';
import { registerStation } from '../core/stations.js';
import { OUTFITS } from '../customize/catalog/clothes.js';
import { likeMom } from '../family/dress-up.js';
import { arms, body, girl, head, HEAD_Y } from '../girl/girl.js';
import { bones, model, rest } from '../girl/model.js';
import { addObstacle } from '../nav/nav.js';
import { closeWaist, joinIn } from '../rooms/ballet/dancers.js';
import { at, DANCES, poser } from '../rooms/ballet/steps.js';
import { floatSmiley, makeBadge, tapArea } from './props.js';

// ---------------------------------------------------------------------------
// The music: old public-domain tunes. [midi note (null: a rest), beats]
// ---------------------------------------------------------------------------
const PIANO = {
  // Tchaikovsky, Dance of the Sugar Plum Fairy
  pirouette: { beat: 0.62, notes: [[79, 0.25], [76, 0.25], [79, 0.5], [78, 0.5], [75, 0.5], [76, 0.5], [74, 0.25], [74, 0.25], [74, 0.5], [73, 0.25], [73, 0.25], [73, 0.5], [72, 0.25], [72, 0.25], [72, 0.5], [71, 0.25], [76, 0.25], [72, 0.25], [76, 0.25], [71, 1]] },
  // Tchaikovsky, Swan Lake
  arabesque: { beat: 0.4, notes: [[76, 2], [69, 0.5], [71, 0.5], [72, 0.5], [74, 0.5], [76, 1.5], [72, 0.5], [76, 1.5], [72, 0.5], [76, 1.5], [69, 0.5], [72, 0.5], [69, 0.5], [65, 0.5], [72, 0.5], [69, 2]] },
  // Strauss, The Blue Danube
  jumps: { beat: 0.34, notes: [[62, 1], [62, 1], [66, 1], [69, 1], [69, 1], [81, 1], [81, 1], [null, 1], [78, 1], [78, 1], [74, 3]] },
};
const hz = (note) => 440 * 2 ** ((note - 69) / 12);
const key = (note, long) => (ctx, out, t) => {
  tone(ctx, out, t, { freq: hz(note), type: 'triangle', gain: 0.17, attack: 0.006, decay: 0.35 + long });
  tone(ctx, out, t, { freq: hz(note) * 2, gain: 0.05, decay: 0.4 });
  tone(ctx, out, t, { freq: hz(note - 12), gain: 0.06, attack: 0.01, decay: 0.3 + long });
};
function play({ beat, notes }) {
  let when = 0;
  notes.forEach(([note, beats]) => {
    if (note) sfx(key(note, beats * beat), { delay: when });
    when += beats * beat;
  });
}

// ---------------------------------------------------------------------------
// Mila dancing. Runs after girl/pose.js has put her in her normal pose, and bends her further
// ---------------------------------------------------------------------------
const strike = poser(model, bones);
let dancing = null; // { dance, t, resolve }
const headTurn = new THREE.Quaternion(), headAt = new THREE.Vector3(), toBody = new THREE.Matrix4();
onTick(() => { if (dancing) arms[0].pivot.rotation.x = -0.9; }); // a busy hand: the toy she carries is tucked away (carry.js)
onLateTick((dt) => {
  if (!dancing) return;
  const d = dancing, { length } = d.dance;
  d.t = Math.min(length, d.t + dt);
  const { pose, turn, lift } = at(d.dance, d.t), { smoothstep } = THREE.MathUtils;
  body.rotation.y = turn;
  body.position.y = lift;
  body.updateMatrixWorld(true);
  strike(pose, Math.min(smoothstep(d.t, 0, 0.4), 1 - smoothstep(d.t, length - 0.45, length)));
  // her hair and what's on her head go along
  model.updateMatrixWorld(true);
  toBody.copy(body.matrixWorld).invert();
  bones.Head.matrixWorld.decompose(headAt, headTurn, new THREE.Vector3());
  headTurn.premultiply(body.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(rest.Head.quat.clone().invert());
  head.quaternion.copy(headTurn);
  head.position.set(0, HEAD_Y - rest.Head.pos.y, -rest.Head.pos.z).applyQuaternion(headTurn).add(headAt.applyMatrix4(toBody));
  if (d.t >= length) {
    dancing = null;
    body.rotation.y = 0;
    body.position.y = 0;
    head.rotation.set(0, 0, 0);
    d.resolve();
  }
});
const danceOnce = (dance) => new Promise((resolve) => { dancing = { dance, t: 0, resolve }; });

// ---------------------------------------------------------------------------
// The teacher
// ---------------------------------------------------------------------------
/** A pair of ballet shoes on their ribbons. */
export function drawBalletShoes(g) {
  g.strokeStyle = '#ff8fbd'; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-24, -4); g.bezierCurveTo(-34, -40, 22, -40, 0, -68); g.moveTo(24, -4); g.bezierCurveTo(34, -40, -22, -40, 0, -68); g.stroke();
  [-1, 1].forEach((s) => {
    g.fillStyle = '#ff8fbd'; g.beginPath(); g.ellipse(s * 24, 24, 19, 42, s * -0.12, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffd9e8'; g.beginPath(); g.ellipse(s * 24, 8, 11, 21, s * -0.12, 0, Math.PI * 2); g.fill();
  });
}

const ORDER = ['pirouette', 'arabesque', 'jumps'];
let next = 0, last = null;
let waist = null; // of Mila's tutu, only in this room
let teacher = null, room = null, wave = 0, waving = false;
onTick((dt, elapsed) => {
  if (!teacher) return;
  waist.visible = !!room.parent;
  if (!room.parent) return;
  wave += ((waving ? 1 : 0) - wave) * Math.min(1, dt * 4);
  teacher.update(dt, elapsed, false, wave > 0.01 ? wave : 0);
});

/** Stand the teacher at (x, z), facing `face`. place: where Mila dances, and which way she faces then. */
export function placeBalletTeacher(parent, x, z, face, place) {
  teacher = likeMom({ name: 'ballet-teacher', hair: '#4a2f28', style: 'bun', tie: '#b48be8', dress: '#9b7bd8' });
  teacher.root.position.set(x, 0, z);
  teacher.root.rotation.y = face;
  teacher.root.add(tapArea(0.75, 1.95, 0.6));
  parent.add(teacher.root);
  waist = closeWaist(bones, OUTFITS.dresses.find((d) => d.id === 'ballerina').color);
  room = parent;
  addObstacle([x - 0.3, x + 0.3, z - 0.3, z + 0.3]);
  const badgeY = 2.5, badge = makeBadge(drawBalletShoes);
  badge.position.set(x, badgeY, z);
  parent.add(badge);
  const spot = new THREE.Vector3(place.x, 0, place.z);
  registerStation({
    id: 'ballet-lesson',
    spot, face: place.face,
    targets: [teacher.root],
    badge, badgeY,
    async arrive() {
      last = ORDER[next];
      next = (next + 1) % ORDER.length;
      const look = spot.clone().add(new THREE.Vector3(-0.15, 0.85, -0.2));
      flyCamera(look.clone().add(new THREE.Vector3(3.9, 2.5, 4.7)), look, 1.1, false); // a little closer
      waving = true;
      play(PIANO[last]);
      joinIn(DANCES[last]);
      await danceOnce(DANCES[last]);
      waving = false;
      burst(girl.position.clone().setY(1), 30);
      flyHome(1.4);
      await floatSmiley();
    },
  });
  return badge;
}

// hook for automated tests
window.__milasBallet = {
  get dancing() { return dancing ? last : null; }, get t() { return dancing ? dancing.t : 0; }, get last() { return last; },
  set next(name) { next = ORDER.indexOf(name); },
};
