// A grown-up with a 3D model in the same style as Mila's (made with Meshy, like hers).
//
// chibi(file, { height, pace }) reads the model once. Call the function it returns for each copy of them (one at
// home, one at the mall): it gives { root, update(dt, elapsed, walking, point) }. root stands on the floor at y = 0;
// point 0..1 lifts the left arm to point at something on that side. To turn them into somebody else (dress-up.js), give that function
// { name, colours: { piece: changes for recolour() }, shapes: { piece: shape => shape }, head: meshes on the head }.
// height: how tall they are, in the world. pace: how far a second of their walk takes them, in the file's own size.
// motions: Meshy's other motions in the file, { name: how many times it goes round }. Each copy then also has act(name) to
// play one (walking off ends it early), stopActing() to be done with it straight away, and `acting`: is one playing?
import * as THREE from 'three';
import { canvasTex } from '../core/helpers.js';
import { onHead, readGlb, recolour, skeletonOf } from '../girl/glb.js';

const GLOW = 0.42; // mostly the flat colours of the picture, like Mila
const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
const euler = new THREE.Euler();
const q = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(euler.set(x, y, z));

const drawn = (size, draw) => {
  const map = canvasTex(size, draw);
  map.flipY = false;
  return new THREE.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: GLOW, transparent: true, depthWrite: false });
};
export const closedEyes = drawn([128, 128], (g, w, h) => {
  const skin = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  skin.addColorStop(0, 'rgba(232,192,169,1)'); skin.addColorStop(0.9, 'rgba(232,192,169,1)'); skin.addColorStop(1, 'rgba(232,192,169,0)');
  g.fillStyle = skin; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#2a1714'; g.lineCap = 'round'; g.lineWidth = 7;
  g.beginPath(); g.moveTo(w * 0.14, h * 0.54); g.quadraticCurveTo(w * 0.5, h * 0.88, w * 0.88, h * 0.5); g.stroke();
});
const smile = drawn([160, 64], (g, w, h) => {
  g.strokeStyle = '#8a4638'; g.lineCap = 'round'; g.lineWidth = 7;
  g.beginPath(); g.moveTo(w * 0.17, h * 0.28); g.quadraticCurveTo(w * 0.5, h * 1.05, w * 0.83, h * 0.28); g.stroke();
});
/** Where the coloured part of the eyes is, for recolour(): its middle and size in the model file. */
export const iris = (x, y, rx, ry) => `(1.0 - smoothstep(0.85, 1.0, length(vec2((abs(vBody.x) - ${x}) / ${rx}, (vBody.y - ${y}) / ${ry})))) * step(0.03, vBody.z) * smoothstep(0.45, 0.7, strong) * smoothstep(0.02, 0.05, bright)`;
const ACT_IN = 0.35, ACT_OUT = 0.5; // seconds to go into a motion, and back to standing
const blobShape = new THREE.CircleGeometry(0.36, 28);
const blobMat = new THREE.MeshBasicMaterial({ color: '#5a3d6b', transparent: true, opacity: 0.16, depthWrite: false });

export function chibi(file, { height, pace, motions = {} }) {
  const waiting = [];
  let ready = false;
  const read = readGlb(file, () => { ready = true; waiting.forEach((o) => { o.visible = true; }); });
  const { gltf, shapeOf, motion, walk, picture } = read, { nameOf, rest, copy } = skeletonOf(read), clip = walk(nameOf);
  const acts = Object.fromEntries(Object.keys(motions).map((name) => [name, motion(name, nameOf)]));
  const looks = { lids: closedEyes, smile };
  const plain = new THREE.MeshLambertMaterial({ map: picture, emissive: '#ffffff', emissiveMap: picture, emissiveIntensity: GLOW });
  const shapes = gltf.nodes.filter((n) => n.mesh !== undefined).map((n) => ({ name: n.name, shape: shapeOf(n.mesh), material: looks[n.name] || plain }));
  let tall = 0;
  shapes.forEach(({ shape }) => { shape.computeBoundingBox(); tall = Math.max(tall, shape.boundingBox.max.y); });
  const size = height / tall;

  return function build(change) {
    const root = new THREE.Group(), { model, bones, names, parentOf, put, turn } = copy();
    model.scale.setScalar(size);
    model.visible = ready;
    if (!ready) waiting.push(model);
    root.add(model);
    let lids;
    shapes.forEach(({ name, shape, material }) => {
      if (change && material === plain) {
        material = change.colours[name] ? recolour(plain.clone(), `${change.name}-${name}`, change.colours[name]) : plain;
        if (change.shapes?.[name]) shape = change.shapes[name](shape);
      }
      const m = put(shape, material);
      m.castShadow = !looks[name];
      if (name === 'lids') lids = m;
    });
    if (change?.head) onHead(bones, rest).add(change.head);
    const blob = new THREE.Mesh(blobShape, blobMat); // soft shadow on the floor
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.014;
    root.add(blob);

    // --- how they move
    const mixer = new THREE.AnimationMixer(model), step = mixer.clipAction(clip).play();
    const kept = new Map(names.map((n) => [n, new THREE.Quaternion()])), hips = new THREE.Vector3();
    const soles = ['Left', 'Right'].flatMap((side) => [[`${side}Foot`, -0.03], [`${side}Foot`, 0.02], [`${side}ToeBase`, 0.05]].map(([name, dz]) => {
      const r = rest[name], foot = rest[`${side}Foot`].pos;
      return { bone: bones[name], at: new THREE.Vector3(foot.x, 0, foot.z + dz + (name.endsWith('Base') ? 0.02 : 0)).sub(r.pos).applyQuaternion(r.quat.clone().invert()) };
    }));
    const seed = Math.random() * 10, now = new THREE.Vector3(), last = new THREE.Vector3(), v = new THREE.Vector3(), toRoot = new THREE.Matrix4();
    let blend = 0, blinkIn = 1 + Math.random() * 3, look = 0, speed = 0.8;

    // --- one of Meshy's motions, read straight from the file at the moment they're at
    const readers = Object.fromEntries(Object.entries(acts).map(([name, { tracks }]) => [name, tracks.map((track) => {
      const [bone, path] = track.name.split('.');
      return { bone: bones[bone], path, read: track.createInterpolant() };
    })]));
    const readQuat = new THREE.Quaternion(), readPos = new THREE.Vector3();
    let acting = null; // { name, at, amount, ending }
    function playActing(dt, walking) {
      const a = acting, { duration } = acts[a.name], end = duration * motions[a.name];
      a.at = Math.min(a.at + dt, end);
      if (walking || a.at >= end - ACT_OUT) a.ending = true;
      a.amount = THREE.MathUtils.clamp(a.amount + (a.ending ? -dt / ACT_OUT : dt / ACT_IN), 0, 1);
      const k = THREE.MathUtils.smoothstep(a.amount, 0, 1);
      readers[a.name].forEach(({ bone, path, read }) => {
        const value = read.evaluate(a.at % duration);
        if (path === 'quaternion') bone.quaternion.slerp(readQuat.fromArray(value), k);
        else bone.position.lerp(readPos.fromArray(value), k);
      });
      if (a.ending && a.amount === 0) acting = null;
    }

    function update(dt, elapsed, walking, point = 0) {
      // how fast they are really going, so their feet don't slide
      root.getWorldPosition(now);
      const gone = Math.hypot(now.x - last.x, now.z - last.z) / Math.max(dt, 0.001);
      last.copy(now);
      if (walking && gone > 0.1 && gone < 4) speed += (gone - speed) * Math.min(1, dt * 8);
      blend += ((walking ? 1 : 0) - blend) * Math.min(1, dt * 8);
      if (blend < 0.002) blend = 0;
      if (blend) {
        mixer.update((dt * speed) / (pace * size));
        names.forEach((n) => kept.get(n).copy(bones[n].quaternion));
        hips.copy(bones.Hips.position);
      } else step.time = 0;

      // standing: a calm sway, arms down, and a slow look around the room
      const t = elapsed + seed, breath = Math.sin(t * 1.9), sway = Math.sin(t * 0.7);
      names.forEach((n) => turn(n, q()));
      bones.Hips.position.copy(rest.Hips.pos);
      bones.Hips.position.x += sway * 0.006;
      turn('Hips', q(0, 0, sway * -0.014));
      turn('Spine', q(0, 0, sway * 0.014));
      turn('Spine1', q(breath * 0.008));
      turn('Spine2', q(breath * 0.008));
      turn('Neck', q());
      let down;
      [['Right', -1], ['Left', 1]].forEach(([side, s]) => {
        turn(`${side}UpLeg`, q(0, 0, sway * 0.012 - s * 0.05)); turn(`${side}Leg`, q()); turn(`${side}Foot`, q(0, 0, s * 0.05)); turn(`${side}ToeBase`, q());
        turn(`${side}Shoulder`, q(0, 0, -s * 0.1));
        const hang = new THREE.Quaternion().setFromAxisAngle(X, -0.06 + Math.sin(t * 1.3 + s) * 0.02).multiply(new THREE.Quaternion().setFromAxisAngle(Z, -s * (1.1 - breath * 0.01)));
        turn(`${side}Arm`, hang);
        if (s > 0) down = hang;
        turn(`${side}ForeArm`, q(0, -s * 0.24, 0)); turn(`${side}Hand`, q()); turn(`${side}HandMiddle4`, q());
      });
      if (point) { // the left arm comes up, straight out to the side
        turn('LeftShoulder', q(0, 0, -0.1 * (1 - point)));
        turn('LeftArm', down.slerp(q(0, 0.1, 0.22), point));
        turn('LeftForeArm', q(0, -0.24 * (1 - point), 0)); turn('LeftHand', q()); turn('LeftHandMiddle4', q());
      }
      look += ((walking ? 0 : Math.sin(t * 0.35) * 0.35) - look) * Math.min(1, dt * 3);
      turn('Head', q(0, look, Math.sin(t * 0.8) * 0.03));
      if (acting) playActing(dt, walking);
      if (blend) {
        names.forEach((n) => { bones[n].quaternion.slerp(kept.get(n), blend); });
        bones.Hips.position.lerp(hips, blend);
      }

      // feet on the floor
      model.position.y = 0;
      root.updateMatrixWorld(true);
      toRoot.copy(root.matrixWorld).invert();
      let low = Infinity;
      soles.forEach((s) => { low = Math.min(low, v.copy(s.at).applyMatrix4(s.bone.matrixWorld).applyMatrix4(toRoot).y); });
      model.position.y = -low;

      blinkIn -= dt;
      lids.visible = blinkIn < 0.12;
      if (blinkIn < 0) blinkIn = 2.5 + Math.random() * 3.5;
    }
    update(0, 0, false);
    return {
      root, update,
      act(name) { if (!acting) acting = { name, at: 0, amount: 0, ending: false }; },
      stopActing() { acting = null; },
      get acting() { return !!acting; },
    };
  };
}
