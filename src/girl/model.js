// Her 3D model: one skeleton with her face, skin, hair and clothes as separate pieces (mila.glb, made with Meshy
// and cut into pieces). Everything is in "body units": feet at 0, the top of her head at about 1.4.
// The file is packed into game.js, because the game is also opened straight from a folder.
import * as THREE from 'three';
import file from './mila.glb';
import { readGlb } from './glb.js';

const { gltf, accessor, shapeOf, motion, walk, picture: herPicture } = readGlb(file, () => { model.visible = true; });
// the picture with all her colours
export const picture = herPicture;

/** Her model. Hidden for the moment it takes to unpack the picture. */
export const model = new THREE.Group();
model.visible = false;

// --- skeleton ---
const skin = gltf.skins[0];
const nodes = gltf.nodes.map((n, i) => {
  const o = skin.joints.includes(i) ? new THREE.Bone() : new THREE.Object3D();
  o.name = (n.name || '').replace('mixamorig:', '');
  if (n.translation) o.position.fromArray(n.translation);
  if (n.rotation) o.quaternion.fromArray(n.rotation);
  return o;
});
gltf.nodes.forEach((n, i) => (n.children || []).forEach((c) => { if (gltf.nodes[c].mesh === undefined) nodes[i].add(nodes[c]); }));
/** Her bones by name (Hips, Spine, Spine1, Spine2, Neck, Head, LeftArm, LeftForeArm, LeftUpLeg, LeftLeg, LeftFoot, TailL...). */
export const bones = {};
const boneList = skin.joints.map((i) => nodes[i]);
boneList.forEach((b) => { bones[b.name] = b; });
model.add(bones.Hips);
const inverse = accessor(skin.inverseBindMatrices);
const skeleton = new THREE.Skeleton(boneList, boneList.map((b, i) => new THREE.Matrix4().fromArray(inverse.array, i * 16)));
/** Where each bone is in the pose she was modelled in (standing, arms out): { pos, quat } in body units. */
export const rest = {};
boneList.forEach((b, i) => {
  const r = rest[b.name] = { pos: new THREE.Vector3(), quat: new THREE.Quaternion() };
  skeleton.boneInverses[i].clone().invert().decompose(r.pos, r.quat, new THREE.Vector3());
});

/** Another skeleton like hers, for another child (child.js): { model, bones, put(shape, material) }. */
export function anotherBody() {
  const own = new THREE.Group(), all = {};
  own.add(bones.Hips.clone(true));
  own.traverse((o) => { if (o.isBone) all[o.name] = o; });
  const bind = new THREE.Skeleton(boneList.map((b) => all[b.name]), skeleton.boneInverses);
  return { model: own, bones: all, put: (geometry, material) => onSkeleton(geometry, material, own, bind) };
}

/** Meshy's walk: { times, tracks: [{ bone, path, values }] }, one full step cycle. */
export const walkClip = walk((i) => nodes[i].name);
/** Her other motions from Meshy, by name (girl.js act() plays them). */
export const motions = Object.fromEntries(['stomp', 'tantrum'].map((n) => [n, motion(n, (i) => nodes[i].name)]));

// --- the pieces ---
/** Put a shape on her skeleton. It needs skinIndex and skinWeight, in body units. */
function onSkeleton(geometry, material, onto = model, bind = skeleton) {
  const m = new THREE.SkinnedMesh(geometry, material);
  m.castShadow = true;
  m.frustumCulled = false;
  m.raycast = () => {}; // taps go through her, to what she stands in front of (and testing every triangle is slow)
  onto.add(m);
  m.bind(bind, new THREE.Matrix4());
  return m;
}
// Her own light: mostly the flat colours of the picture, with a little of the room's light on top.
const GLOW = 0.42;
/** A material showing her picture. */
export function pictureMat(opts = {}) {
  return new THREE.MeshLambertMaterial({ map: picture, emissive: '#ffffff', emissiveMap: picture, emissiveIntensity: GLOW, ...opts });
}
/**
 * The same, in another colour: the folds and strands of the picture stay, the colour changes.
 * light: how bright the picture's own colour is there. only: recolour just the pink parts (the sneakers).
 * Use tint(material, colour), or null for the picture's own colour. fabric(material, texture) lays a pattern on it.
 */
export function tintMat(light, { only = false, ...opts } = {}) {
  const m = pictureMat(opts);
  const u = m.userData.uniforms = { uTint: { value: new THREE.Color() }, uMode: { value: 0 }, uFabric: { value: null } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 uv1;\nvarying vec2 vFabricUv;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvFabricUv = vec2(uv1.x, 1.0 - uv1.y);');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uTint; uniform float uMode; uniform sampler2D uFabric; varying vec2 vFabricUv;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        if (uMode > 0.5) {
          vec3 own = diffuseColor.rgb;
          float shade = min(pow(dot(own, vec3(0.2126, 0.7152, 0.0722)) / ${light.toFixed(4)}, 0.6), 1.3);
          vec3 cloth = uMode > 1.5 ? texture2D(uFabric, vFabricUv).rgb : uTint;
          float k = ${only ? 'smoothstep(0.12, 0.3, max(own.r, max(own.g, own.b)) - min(own.r, min(own.g, own.b)))' : '1.0'};
          diffuseColor.rgb = mix(own, min(cloth * shade, vec3(1.0)), k);
        }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= diffuseColor.rgb;');
  };
  m.customProgramCacheKey = () => `mila-tint-${light}-${only}`;
  return m;
}
export function tint(m, colour) {
  const u = m.userData.uniforms;
  u.uMode.value = colour ? 1 : 0;
  if (colour) u.uTint.value.set(colour);
}
export function fabric(m, texture) {
  texture.wrapS = THREE.RepeatWrapping;
  m.userData.uniforms.uMode.value = 2;
  m.userData.uniforms.uFabric.value = texture;
}

const plain = pictureMat();
/** Her pieces by name: face, skin, legs, feet, under, hair, tails, bows, shirt (with hem or tuck below it), shorts, leggings, jeans, shoes, lids. */
export const pieces = {};
gltf.nodes.forEach((n) => {
  if (n.mesh === undefined) return;
  pieces[n.name] = onSkeleton(shapeOf(n.mesh), plain);
});

/** Just her left pigtail or its bow, as a loose shape around the point where it's tied, to use somewhere else. */
export function loose(name) {
  const g = pieces[name].geometry, p = g.attributes.position, keep = [];
  for (let i = 0; i < g.index.count; i += 3) if (p.getX(g.index.getX(i)) > 0) keep.push(g.index.getX(i), g.index.getX(i + 1), g.index.getX(i + 2));
  const out = new THREE.BufferGeometry(), t = rest.TailL.pos;
  ['position', 'normal', 'uv'].forEach((k) => out.setAttribute(k, g.attributes[k].clone()));
  out.setIndex(keep);
  return out.toNonIndexed().translate(-t.x, -t.y, -t.z);
}

// ---------------------------------------------------------------------------
// Things made in code (boots, skirts...) on her skeleton
// ---------------------------------------------------------------------------
const skirts = [];
/** How far she sits, 0..1, with straight legs and with bent knees. */
export function setSeated(straight, bent) {
  skirts.forEach((m) => { m.morphTargetInfluences[0] = straight; m.morphTargetInfluences[1] = bent; });
}
/** Is she wearing a skirt or a dress? */
export const inSkirt = () => skirts.some((m) => m.visible);
function addSeatShapes(g, seated) {
  const p = g.attributes.position, shapes = [], normals = [];
  [false, true].forEach((bent) => {
    const s = g.clone(), q = s.attributes.position;
    for (let i = 0; i < p.count; i++) q.setXYZ(i, ...seated(p.getX(i), p.getY(i), p.getZ(i), bent));
    s.computeVertexNormals();
    shapes.push(q); normals.push(s.attributes.normal);
  });
  g.morphAttributes = { position: shapes, normal: normals };
}
const boneIndex = Object.fromEntries(boneList.map((b, i) => [b.name, i]));
/**
 * Dress her in something made of ordinary meshes, placed in body units on `group` (which is not in the scene itself).
 * weights(x, y, z) says which bones move that point: { bone: amount }. Returns sync(): call it after changing
 * what is visible or which material a mesh has. sync.pairs: each mesh in the group with the one on her skeleton.
 * seated(x, y, z, mesh, bent), for a skirt: where that point goes (before the bones move it) when she sits, with her
 * legs straight or with her knees bent. setSeated() blends to it.
 */
export function wear(group, weights, seated) {
  group.updateMatrixWorld(true);
  const pairs = [];
  group.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld), p = g.attributes.position;
    const si = new Uint8Array(p.count * 4), sw = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) {
      const list = Object.entries(weights(p.getX(i), p.getY(i), p.getZ(i))).filter((e) => e[1] > 0.001).sort((a, b) => b[1] - a[1]).slice(0, 4);
      const sum = list.reduce((s, e) => s + e[1], 0);
      list.forEach(([name, v], k) => { si[i * 4 + k] = boneIndex[name]; sw[i * 4 + k] = v / sum; });
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    if (seated) addSeatShapes(g, (...at) => seated(...at.slice(0, 3), o, at[3]));
    const m = onSkeleton(g, o.material);
    if (seated) skirts.push(m);
    pairs.push([o, m]);
  });
  const sync = () => pairs.forEach(([o, m]) => {
    let shown = true;
    for (let q = o; q; q = q.parent) shown = shown && q.visible;
    m.visible = shown;
    m.material = o.material;
  });
  sync();
  sync.pairs = pairs;
  return sync;
}
