import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type Point = [number, number, number];
export const { lerp, smoothstep } = THREE.MathUtils;

// Sample a pair of surface coordinates. The same coordinates also serve as
// texture UVs, so graphics can follow the exact curvature of their panel.
export function surface(columns: number, rows: number, point: (u: number, v: number) => Point) {
  const positions = [];
  const uv = [];
  const indices = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) {
      const u = i / columns;
      const v = j / rows;
      positions.push(...point(u, v));
      uv.push(u, v);
      if (!i || !j) continue;
      const end = j * (columns + 1) + i;
      const start = end - columns - 2;
      indices.push(start, start + 1, end, start, end, end - 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function line(points: Point[], radius: number) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(curve, Math.max(8, points.length), radius, 6);
}

export function metal(color: number, roughness = 0.26, metalness = 0.83) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide });
}

// Materials are local to each moving part. Batch multiple surfaces of a
// single finish so fine trim and repeated wheel details share draw calls.
export function part() {
  const batches = new Map<THREE.Material, THREE.BufferGeometry[]>();
  function add(material: THREE.Material, geometry: THREE.BufferGeometry) {
    const batch = batches.get(material) ?? [];
    batch.push(geometry);
    batches.set(material, batch);
  }
  function finish() {
    const group = new THREE.Group();
    for (const [material, meshes] of batches) {
      group.add(new THREE.Mesh(meshes.length === 1 ? meshes[0] : mergeGeometries(meshes), material));
    }
    return group;
  }
  return { add, finish };
}
