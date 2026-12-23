import * as THREE from "three";
import { chassis, powertrain, suspension } from "./running-gear";
import { contactShadow, headlights } from "./vehicle-finish";
import { bumper, cabin, deckPanel, door, fender, lamp, mirror, sill, wordmark } from "./concept-body";
import { wheel } from "./concept-wheel";
import type { Point } from "./concept-geometry";

export const duration = 10.2;

function progress(time: number, start: number, length: number) {
  return THREE.MathUtils.smootherstep(time, start, start + length);
}

export function assemble(scene: THREE.Scene) {
  const updates: ((time: number) => void)[] = [];
  const mechanics = new THREE.Group();
  scene.add(mechanics);

  function fit(group: THREE.Group, start: number, offset: Point, length = 0.9, parent: THREE.Object3D = scene) {
    parent.add(group);
    const origin = group.position.clone();
    const travel = new THREE.Vector3(...offset);
    const surfaces: { material: THREE.Material; transparent: boolean }[] = [];
    group.traverse(part => {
      if (!(part instanceof THREE.Mesh)) return;
      const material = part.material;
      material.forceSinglePass = true;
      surfaces.push({ material, transparent: material.transparent });
    });
    updates.push(time => {
      group.visible = time > start;
      if (!group.visible) return;
      group.position.copy(origin).addScaledVector(travel, 1 - progress(time, start, length));
      const alpha = progress(time, start, length * 0.38);
      for (const { material, transparent } of surfaces) {
        material.opacity = alpha;
        material.transparent = transparent || alpha < 1;
        material.depthWrite = !material.transparent;
      }
    });
  }

  const logo = wordmark();
  const projectors: Point[] = [];
  const brakes = wheel(true);
  const rims = wheel(false);
  fit(chassis(0), 0.08, [0, -0.38, 0.15], 0.94, mechanics);
  fit(powertrain(), 1.05, [0, 1.15, 0.1], 0.94, mechanics);
  for (const side of [-1, 1]) {
    const delay = side < 0 ? 0.12 : 0;
    fit(chassis(side), 0.33 + delay, [side * 0.78, 0.32, 0], 0.94, mechanics);
    for (const z of [1.495, -1.155]) {
      const lag = delay + (z < 0 ? 0.21 : 0);
      fit(suspension(side, z), 1.68 + lag, [side * 0.7, 0.48, 0], 0.94, mechanics);
      for (const template of [brakes, rims]) {
        const hub = template.clone();
        hub.children.forEach(mesh => {
          if (mesh instanceof THREE.Mesh) mesh.material = mesh.material.clone();
        });
        hub.rotation.z = -side * Math.PI / 2;
        if (template === brakes) hub.rotateY(z < 0 ? -1.21 : 1.21);
        hub.position.set(side * 0.84, 0.36, z);
        if (template === brakes) fit(hub, 2.12 + lag, [side * 0.8, 0, 0]);
        else fit(hub, 2.46 + lag, [side * 1.12, 0.05, 0]);
      }
      fit(fender(side, z), (z < 0 ? 4.05 : 3.74) + delay, [side * 0.69, 0.43, z * 0.12]);
    }
    fit(sill(side), 3.48 + delay, [side * 0.85, 0.16, 0]);
    fit(door(side, logo), 4.37 + delay, [side * 1.05, 0.14, 0]);
    fit(mirror(side), 4.91 + delay, [side * 0.52, 0.35, 0]);
    const { group, leds, point } = lamp(side);
    if (side < 0) projectors.push(point);
    fit(group, 5.37 + delay, [side * 0.24, 0.35, -0.62], 0.75);
    updates.push(time => {
      leds.forEach((led, i) => {
        led.emissiveIntensity = progress(time, 6.27 + i * 0.09, 0.2) * 5;
      });
    });
  }
  fit(bumper(true), 3.8, [0, 0.12, 0.54]);
  fit(deckPanel(false), 4.19, [0, 1.04, 0.17]);
  fit(bumper(false), 4.29, [0, 0.16, -0.49]);
  fit(deckPanel(true), 4.65, [0, 0.95, -0.17]);
  fit(cabin(false), 4.56, [0, 0.91, 0]);
  fit(cabin(true), 5.04, [0, 0.94, -0.14]);

  const shadow = contactShadow();
  const { group, lens, spill } = headlights(projectors);
  const key = new THREE.PointLight(0xe4efff, 0, 6);
  scene.add(group, shadow, key);

  return (time: number, camera: THREE.PerspectiveCamera) => {
    mechanics.visible = time < 5.65;
    for (const update of updates) update(time);
    shadow.material.opacity = progress(time, 0.16, 2.9);
    const ignition = progress(time, 6.69, 0.38);
    group.visible = ignition > 0;
    lens.opacity = ignition * 0.78;
    spill.opacity = ignition * 0.48;
    const sweep = THREE.MathUtils.clamp((time - 6.85) / 2.36, 0, 1);
    key.position.set(-2.55, 1.16, -3.2 + 7.5 * sweep);
    key.intensity = 3.45 * Math.sin(sweep * Math.PI) ** 2;

    const build = progress(time, 0.3, 5.85);
    const orbit = progress(time, 6.15, duration - 6.15);
    const azimuth = 0.94 + build * 1.57 - orbit * 0.232;
    const distance = 10.3 - progress(time, 4.7, 1.8) * 1.25 - orbit * 0.48;
    camera.position.set(-Math.sin(azimuth) * distance, 4.9 - build * 2.44 - orbit * 0.48,
      Math.cos(azimuth) * distance);
    camera.lookAt(0, 0.62 + 0.12 * (1 - build), -0.162 * build);
  };
}
