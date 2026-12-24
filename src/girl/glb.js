// Reads our own 3D character files (.glb, made with Meshy and packed into game.js, because the game is also opened
// straight from a folder). Only what those files need: one skeleton, one picture with all the colours, one walk.
import * as THREE from 'three';

const TYPES = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const SIZES = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const NAMES = { POSITION: 'position', NORMAL: 'normal', TEXCOORD_0: 'uv', TEXCOORD_1: 'uv1', JOINTS_0: 'skinIndex', WEIGHTS_0: 'skinWeight' };

/**
 * file: the bytes. onPicture: called when the picture is unpacked (a moment later).
 * Returns { gltf, accessor(i), shapeOf(mesh), motion(name, nameOf), walk(nameOf), picture }.
 */
export function readGlb(file, onPicture) {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  const jsonLength = view.getUint32(12, true);
  const gltf = JSON.parse(new TextDecoder().decode(file.subarray(20, 20 + jsonLength)));
  const bin = file.slice(28 + jsonLength); // a copy, so it starts on a whole number

  function accessor(index) {
    const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView];
    const size = SIZES[a.type], Type = TYPES[a.componentType], bytes = Type.BYTES_PER_ELEMENT;
    const start = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || size * bytes;
    const out = new Type(a.count * size);
    for (let i = 0; i < a.count; i++) out.set(new Type(bin.buffer, start + i * stride, size), i * size);
    return new THREE.BufferAttribute(out, size, !!a.normalized);
  }
  function shapeOf(mesh) {
    const p = gltf.meshes[mesh].primitives[0], g = new THREE.BufferGeometry();
    for (const [k, i] of Object.entries(p.attributes)) g.setAttribute(NAMES[k], accessor(i));
    g.setIndex(accessor(p.indices));
    return g;
  }
  /** One of Meshy's motions in the file. nameOf(node index) is what the bone is called in the game. */
  const motion = (called, nameOf) => clip(gltf.animations.find((a) => a.name === called), nameOf);
  /** Meshy's walk, one full step cycle: always the first motion. */
  const walk = (nameOf) => clip(gltf.animations[0], nameOf);
  const clip = (animation, nameOf) => new THREE.AnimationClip(animation.name, -1, animation.channels.map((c) => {
    const s = animation.samplers[c.sampler], name = nameOf(c.target.node);
    const times = accessor(s.input).array, values = accessor(s.output).array;
    return c.target.path === 'rotation'
      ? new THREE.QuaternionKeyframeTrack(`${name}.quaternion`, times, values)
      : new THREE.VectorKeyframeTrack(`${name}.position`, times, values);
  }));

  const picture = new THREE.Texture();
  picture.flipY = false;
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.anisotropy = 8;
  const v = gltf.bufferViews[gltf.images[0].bufferView];
  const url = URL.createObjectURL(new Blob([bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)], { type: gltf.images[0].mimeType }));
  const img = new Image();
  img.onload = () => { picture.image = img; picture.needsUpdate = true; URL.revokeObjectURL(url); onPicture(); };
  img.src = url;

  return { gltf, accessor, shapeOf, motion, walk, picture };
}

/**
 * The skeleton in such a file. rest: where each bone is in the pose they were modelled in ({ pos, quat }).
 * copy() makes one more: { model, bones, names, parentOf, put(shape, material), turn(name, by) }.
 */
export function skeletonOf({ gltf, accessor }) {
  const skin = gltf.skins[0], nameOf = (i) => gltf.nodes[i].name.replace('mixamorig:', '');
  const inverse = accessor(skin.inverseBindMatrices);
  const inverses = skin.joints.map((_, i) => new THREE.Matrix4().fromArray(inverse.array, i * 16));
  const rest = {};
  skin.joints.forEach((j, i) => {
    const r = rest[nameOf(j)] = { pos: new THREE.Vector3(), quat: new THREE.Quaternion() };
    inverses[i].clone().invert().decompose(r.pos, r.quat, new THREE.Vector3());
  });
  function copy() {
    const model = new THREE.Group();
    const all = gltf.nodes.map((n, i) => {
      const o = skin.joints.includes(i) ? new THREE.Bone() : new THREE.Object3D();
      o.name = nameOf(i);
      return o;
    });
    gltf.nodes.forEach((n, i) => (n.children || []).forEach((c) => { if (gltf.nodes[c].mesh === undefined) all[i].add(all[c]); }));
    const list = skin.joints.map((i) => all[i]), bones = Object.fromEntries(list.map((b) => [b.name, b]));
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
    const put = (shape, material) => {
      const m = new THREE.SkinnedMesh(shape, material);
      m.castShadow = true;
      m.frustumCulled = false;
      m.raycast = () => {}; // taps go through them
      model.add(m);
      m.bind(skeleton, new THREE.Matrix4());
      return m;
    };
    return { model, bones, names: list.map((b) => b.name), parentOf, put, turn: turner(bones, rest) };
  }
  return { nameOf, rest, copy };
}

/** turn(name, by): turn a joint around the body's own axes, from the pose they were modelled in, on top of its parent's turn. */
export function turner(bones, rest) {
  const turns = {}, none = new THREE.Quaternion();
  return (name, by) => {
    const p = rest[bones[name].parent.name] ? bones[name].parent.name : null, up = turns[p] || none;
    turns[name] = up.clone().multiply(by);
    const parentQuat = p ? up.clone().multiply(rest[p].quat) : none.clone();
    bones[name].quaternion.copy(parentQuat.invert().multiply(turns[name].clone().multiply(rest[name].quat)));
  };
}

/** A group for ordinary meshes, placed in the size of the model as it was made, that go along with the head. */
export function onHead(bones, rest) {
  const g = new THREE.Group();
  g.quaternion.copy(rest.Head.quat).invert();
  g.position.copy(rest.Head.pos).negate().applyQuaternion(g.quaternion);
  bones.Head.add(g);
  return g;
}

/**
 * Change colours in someone's picture; the folds and strands stay. Each change: { colour, light, where }.
 * light: how bright the picture is there. where: GLSL that gives 0..1, from `own` (the picture's colour), `bright` (how
 * light that is), `strong` (how strong a colour: 0 is grey) and `vBody` (the place on the body). name: one per set of `where`s.
 */
export function recolour(material, name, changes) {
  const tones = changes.map(({ colour }) => ({ value: new THREE.Color(colour) }));
  material.onBeforeCompile = (s) => {
    tones.forEach((t, i) => { s.uniforms[`uTone${i}`] = t; });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBody;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBody = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vBody; ${tones.map((_, i) => `uniform vec3 uTone${i};`).join(' ')}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 own = texture2D(map, vMapUv).rgb;
        float bright = dot(own, vec3(0.2126, 0.7152, 0.0722)), strong = 1.0 - own.b / max(own.r, 0.001);
        ${changes.map(({ light, where }, i) => `diffuseColor.rgb = mix(diffuseColor.rgb, ${light ? `min(uTone${i} * min(pow(bright / ${light.toFixed(4)}, 0.7), 1.4), vec3(1.0))` : `uTone${i}`}, ${where});`).join('\n')}`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= diffuseColor.rgb;');
  };
  material.customProgramCacheKey = () => `recolour-${name}`;
  return material;
}
