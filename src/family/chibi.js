// A grown-up with a 3D model in the same style as Mila's (made with Meshy, like hers). Works like buildPerson() in
// person.js and gives back the same things, so wherever Mom or Dad goes it doesn't matter which one made them.
//
// chibi(file, { height, pace }) reads the model once. Call the function it returns for each copy of them (one at
// home, one at the mall): it gives { root, update(dt, elapsed, walking) }. root stands on the floor at y = 0.
// height: how tall they are, in the world. pace: how far a second of their walk takes them, in the file's own size.
import * as THREE from 'three';
import { canvasTex } from '../core/helpers.js';
import { readGlb } from '../girl/glb.js';

const GLOW = 0.42; // mostly the flat colours of the picture, like Mila
const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
const euler = new THREE.Euler();
const q = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(euler.set(x, y, z));

const drawn = (size, draw) => {
  const map = canvasTex(size, draw);
  map.flipY = false;
  return new THREE.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: GLOW, transparent: true, depthWrite: false });
};
const closedEyes = drawn([128, 128], (g, w, h) => {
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
const blobShape = new THREE.CircleGeometry(0.36, 28);
const blobMat = new THREE.MeshBasicMaterial({ color: '#5a3d6b', transparent: true, opacity: 0.16, depthWrite: false });

export function chibi(file, { height, pace }) {
  const waiting = [];
  let ready = false;
  const { gltf, accessor, shapeOf, walk, picture } = readGlb(file, () => { ready = true; waiting.forEach((o) => { o.visible = true; }); });
  const skin = gltf.skins[0];
  const nameOf = (i) => gltf.nodes[i].name.replace('mixamorig:', '');
  const clip = walk(nameOf);
  const inverse = accessor(skin.inverseBindMatrices);
  const inverses = skin.joints.map((_, i) => new THREE.Matrix4().fromArray(inverse.array, i * 16));
  const rest = {}; // where each bone is in the pose they were modelled in (standing, arms out)
  skin.joints.forEach((j, i) => {
    const r = rest[nameOf(j)] = { pos: new THREE.Vector3(), quat: new THREE.Quaternion() };
    inverses[i].clone().invert().decompose(r.pos, r.quat, new THREE.Vector3());
  });
  const looks = { lids: closedEyes, smile };
  const plain = new THREE.MeshLambertMaterial({ map: picture, emissive: '#ffffff', emissiveMap: picture, emissiveIntensity: GLOW });
  const shapes = gltf.nodes.filter((n) => n.mesh !== undefined).map((n) => ({ name: n.name, shape: shapeOf(n.mesh), material: looks[n.name] || plain }));
  let tall = 0;
  shapes.forEach(({ shape }) => { shape.computeBoundingBox(); tall = Math.max(tall, shape.boundingBox.max.y); });
  const size = height / tall;

  return function build() {
    const root = new THREE.Group(), model = new THREE.Group();
    model.scale.setScalar(size);
    model.visible = ready;
    if (!ready) waiting.push(model);
    root.add(model);

    // --- their own skeleton
    const all = gltf.nodes.map((n, i) => {
      const o = skin.joints.includes(i) ? new THREE.Bone() : new THREE.Object3D();
      o.name = nameOf(i);
      return o;
    });
    gltf.nodes.forEach((n, i) => (n.children || []).forEach((c) => { if (gltf.nodes[c].mesh === undefined) all[i].add(all[c]); }));
    const list = skin.joints.map((i) => all[i]), bones = Object.fromEntries(list.map((b) => [b.name, b]));
    const names = list.map((b) => b.name);
    const parentOf = Object.fromEntries(list.map((b) => [b.name, rest[b.parent.name] ? b.parent.name : null]));
    list.forEach((b) => { // from the pose they were modelled in, not a frame of the walk
      const r = rest[b.name], p = rest[parentOf[b.name]];
      if (!p) { b.position.copy(r.pos); b.quaternion.copy(r.quat); return; }
      const back = p.quat.clone().invert();
      b.position.copy(r.pos).sub(p.pos).applyQuaternion(back);
      b.quaternion.copy(back.multiply(r.quat));
    });
    model.add(bones.Hips);
    const skeleton = new THREE.Skeleton(list, inverses);
    let lids;
    shapes.forEach(({ name, shape, material }) => {
      const m = new THREE.SkinnedMesh(shape, material);
      m.castShadow = material === plain;
      m.frustumCulled = false;
      model.add(m);
      m.bind(skeleton, new THREE.Matrix4());
      if (name === 'lids') lids = m;
    });
    const blob = new THREE.Mesh(blobShape, blobMat); // soft shadow on the floor
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.014;
    root.add(blob);

    // --- how they move
    const mixer = new THREE.AnimationMixer(model), step = mixer.clipAction(clip).play();
    const kept = new Map(names.map((n) => [n, new THREE.Quaternion()])), hips = new THREE.Vector3();
    const turns = {};
    /** Turn a joint around the body's own axes, from the pose they were modelled in. */
    const turn = (name, by) => {
      const p = parentOf[name], up = turns[p] || q();
      turns[name] = up.clone().multiply(by);
      bones[name].quaternion.copy((p ? up.clone().multiply(rest[p].quat) : q()).invert().multiply(turns[name].clone().multiply(rest[name].quat)));
    };
    const soles = ['Left', 'Right'].flatMap((side) => [[`${side}Foot`, -0.03], [`${side}Foot`, 0.02], [`${side}ToeBase`, 0.05]].map(([name, dz]) => {
      const r = rest[name], foot = rest[`${side}Foot`].pos;
      return { bone: bones[name], at: new THREE.Vector3(foot.x, 0, foot.z + dz + (name.endsWith('Base') ? 0.02 : 0)).sub(r.pos).applyQuaternion(r.quat.clone().invert()) };
    }));
    const seed = Math.random() * 10, now = new THREE.Vector3(), last = new THREE.Vector3(), v = new THREE.Vector3(), toRoot = new THREE.Matrix4();
    let blend = 0, blinkIn = 1 + Math.random() * 3, look = 0, speed = 0.8;

    function update(dt, elapsed, walking) {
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
      [['Right', -1], ['Left', 1]].forEach(([side, s]) => {
        turn(`${side}UpLeg`, q(0, 0, sway * 0.012 - s * 0.05)); turn(`${side}Leg`, q()); turn(`${side}Foot`, q(0, 0, s * 0.05)); turn(`${side}ToeBase`, q());
        turn(`${side}Shoulder`, q(0, 0, -s * 0.1));
        turn(`${side}Arm`, new THREE.Quaternion().setFromAxisAngle(X, -0.06 + Math.sin(t * 1.3 + s) * 0.02).multiply(new THREE.Quaternion().setFromAxisAngle(Z, -s * (1.1 - breath * 0.01))));
        turn(`${side}ForeArm`, q(0, -s * 0.24, 0)); turn(`${side}Hand`, q()); turn(`${side}HandMiddle4`, q());
      });
      look += ((walking ? 0 : Math.sin(t * 0.35) * 0.35) - look) * Math.min(1, dt * 3);
      turn('Head', q(0, look, Math.sin(t * 0.8) * 0.03));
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
    return { root, update };
  };
}
