// The red part of an elf hat: a cone in one piece whose top flops over to the side. Mila's hat and the dogs' hats use it.
import * as THREE from 'three';

/** A cone of `radius` starting at height `bottom`, straight up at first and bending over to end at (tipX, tipY, tipZ), where the pompom goes. */
export function floppyCone(radius, bottom, tipX, tipY, tipZ = 0) {
  const curve = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(0, bottom), new THREE.Vector2(0, bottom + (tipY - bottom) * 0.86), new THREE.Vector2(tipX, tipY));
  const geometry = new THREE.ConeGeometry(radius, 1, 24, 16, true);
  const pos = geometry.attributes.position;
  const nor = geometry.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) + 0.5; // 0 at the brim, 1 at the tip
    const c = curve.getPoint(t);
    const up = curve.getTangent(t);
    const x = pos.getX(i), nx = nor.getX(i), ny = nor.getY(i);
    pos.setXYZ(i, c.x + x * up.y, c.y - x * up.x, pos.getZ(i) + tipZ * t);
    nor.setXYZ(i, nx * up.y + ny * up.x, ny * up.y - nx * up.x, nor.getZ(i));
  }
  return geometry;
}
