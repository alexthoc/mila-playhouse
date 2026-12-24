// Reads our own 3D character files (.glb, made with Meshy and packed into game.js, because the game is also opened
// straight from a folder). Only what those files need: one skeleton, one picture with all the colours, one walk.
import * as THREE from 'three';

const TYPES = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const SIZES = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const NAMES = { POSITION: 'position', NORMAL: 'normal', TEXCOORD_0: 'uv', TEXCOORD_1: 'uv1', JOINTS_0: 'skinIndex', WEIGHTS_0: 'skinWeight' };

/**
 * file: the bytes. onPicture: called when the picture is unpacked (a moment later).
 * Returns { gltf, accessor(i), shapeOf(mesh), walk(nameOf), picture }.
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
  /** Meshy's walk, one full step cycle. nameOf(node index) is what the bone is called in the game. */
  const walk = (nameOf) => new THREE.AnimationClip('walk', -1, gltf.animations[0].channels.map((c) => {
    const s = gltf.animations[0].samplers[c.sampler], name = nameOf(c.target.node);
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

  return { gltf, accessor, shapeOf, walk, picture };
}
