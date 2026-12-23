import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

type Point = [number, number, number];
const yAxis = new THREE.Vector3(0, 1, 0);

// Dimensions in metres, relative to the centre of the vehicle. Batch each
// moving unit by finish so the engine's plumbing doesn't cost a draw per pipe.
function unit() {
  const batches = new Map<number, THREE.BufferGeometry[]>();
  function add(shape: THREE.BufferGeometry, color: number) {
    const geometry = shape.index ? shape.toNonIndexed() : shape;
    const batch = batches.get(color) ?? [];
    batch.push(geometry);
    batches.set(color, batch);
  }
  function casing(color: number, at: Point, size: Point, roll = 0) {
    add(new RoundedBoxGeometry(...size, 1, 0.018).rotateZ(roll).translate(...at), color);
  }
  function rod(color: number, start: Point, end: Point, radius: number) {
    const a = new THREE.Vector3(...start);
    const b = new THREE.Vector3(...end);
    const direction = b.clone().sub(a);
    const rotation = new THREE.Quaternion().setFromUnitVectors(yAxis, direction.clone().normalize());
    const centre = a.lerp(b, 0.5);
    add(new THREE.CylinderGeometry(radius, radius, direction.length(), 16)
      .applyQuaternion(rotation).translate(centre.x, centre.y, centre.z), color);
  }
  function tube(color: number, points: Point[], radius: number) {
    const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    add(new THREE.TubeGeometry(path, points.length * 2, radius, 8, false), color);
  }
  function finish() {
    const group = new THREE.Group();
    for (const [color, parts] of batches) {
      const geometry = mergeGeometries(parts);
      const material = new THREE.MeshStandardMaterial({ color, metalness: 0.73, roughness: 0.32 });
      group.add(new THREE.Mesh(geometry, material));
      parts.forEach(part => part.dispose());
    }
    return group;
  }
  return { casing, rod, tube, finish };
}

const alloy = 0x939da5;
const steel = 0x47515b;
const carbon = 0x242931;
const copper = 0x9a4935;

export function chassis(side: number) {
  const { casing, rod, finish } = unit();
  if (!side) {
    casing(carbon, [0, 0.17, 0.05], [1.32, 0.09, 1.74]);
    casing(steel, [0, 0.24, 0], [0.26, 0.15, 2.6]);
    for (const z of [-1.87, -1.18, -0.75, 0.7, 1.48, 1.99]) {
      casing(alloy, [0, 0.23, z], [1.23, 0.09, 0.095]);
    }
    // Front heat exchanger, closely spaced fins and cross-bracing.
    casing(carbon, [0, 0.365, -1.76], [1.01, 0.276, 0.09]);
    for (let i = -12; i <= 12; i++) {
      casing(steel, [i * 0.038, 0.365, -1.81], [0.012, 0.244, 0.014]);
    }
    for (const x of [-0.48, 0.48]) {
      rod(alloy, [x, 0.55, -1.14], [-x, 0.27, -1.7], 0.021);
      rod(steel, [x, 0.21, 0.6], [x, 0.78, 0.71], 0.045);
      rod(steel, [x, 0.78, 0.71], [-x, 0.26, 0.68], 0.031);
      casing(carbon, [x * 0.69, 0.3, -0.46], [0.43, 0.14, 0.19]);
    }
    rod(alloy, [-0.49, 0.76, 0.71], [0.49, 0.76, 0.71], 0.039);
    rod(alloy, [-0.49, 0.61, -1.16], [0.49, 0.61, -1.16], 0.031);
    for (let i = -4; i <= 4; i++) casing(steel, [i * 0.135, 0.215, 0], [0.032, 0.015, 1.46]);
  } else {
    casing(steel, [side * 0.74, 0.245, 0.1], [0.13, 0.15, 1.7]);
    casing(alloy, [side * 0.53, 0.24, 0.06], [0.105, 0.12, 3.88]);
    rod(alloy, [side * 0.62, 0.32, -0.72], [side * 0.62, 0.32, 0.68], 0.02);
    for (const z of [-1.16, 1.49]) {
      for (const delta of [-0.38, 0.38]) {
        rod(alloy, [side * 0.54, 0.23, z + delta], [side * 0.49, 0.64, z], 0.041);
      }
      rod(steel, [0, 0.24, z], [side * 0.5, 0.64, z], 0.033);
    }
    rod(alloy, [side * 0.7, 0.24, 0.69], [side * 0.54, 0.72, 0.82], 0.04);
    rod(steel, [0, 0.27, 0.75], [side * 0.54, 0.72, 0.82], 0.04);
  }
  return finish();
}

export function powertrain() {
  const { casing, rod, tube, finish } = unit();
  casing(steel, [0, 0.44, 1.13], [0.52, 0.38, 0.73]);
  casing(alloy, [0, 0.4, 1.68], [0.36, 0.29, 0.42]);
  casing(carbon, [0, 0.69, 1.13], [0.27, 0.14, 0.72]);
  for (const side of [-1, 1]) {
    const x = side * 0.255;
    casing(alloy, [x, 0.54, 1.13], [0.26, 0.22, 0.7], -side * 0.55);
    casing(0x9f2521, [x, 0.68, 1.13], [0.21, 0.105, 0.69], -side * 0.38);
    casing(alloy, [x, 0.737, 1.13], [0.043, 0.015, 0.58], -side * 0.38);
    for (let i = 0; i < 4; i++) {
      const z = 0.9 + i * 0.15;
      tube(alloy, [[0, 0.73, z], [x * 0.55, 0.8, z], [x * 0.77, 0.67, z]], 0.045);
      tube(copper, [[x, 0.55, z], [x * 1.73, 0.5, z], [x * 1.69, 0.35, z + 0.1], [x, 0.34, 1.65]], 0.027);
      rod(alloy, [x, 0.69, z], [x, 0.75, z], 0.019);
    }
    tube(alloy, [[x, 0.34, 1.65], [x, 0.47, 1.83], [x * 0.56, 0.42, 2.08]], 0.05);
    tube(carbon, [[x, 0.58, 1.48], [x * 1.45, 0.64, 1.62], [x * 1.72, 0.63, 1.82]], 0.085);
  }
  return finish();
}

export function suspension(side: number, z: number) {
  const { rod, tube, finish } = unit();
  const x = side * 0.74;
  rod(steel, [0, 0.36, z], [x, 0.36, z], 0.045);
  rod(alloy, [x, 0.36, z], [side * 0.82, 0.36, z], 0.09);
  for (const y of [0.24, 0.48]) {
    for (const offset of [-0.22, 0.22]) {
      rod(alloy, [x, y + 0.025, z], [side * 0.47, y, z + offset], 0.021);
    }
  }
  rod(steel, [x, 0.25, z], [side * 0.5, 0.66, z], 0.045);
  const coil: Point[] = [];
  for (let i = 0; i <= 64; i++) {
    const t = i / 64;
    const angle = t * Math.PI * 12;
    coil.push([side * (0.66 - t * 0.15) + 0.07 * Math.cos(angle),
      0.39 + 0.255 * t + side * 0.04 * Math.cos(angle), z + 0.08 * Math.sin(angle)]);
  }
  tube(copper, coil, 0.013);
  return finish();
}
