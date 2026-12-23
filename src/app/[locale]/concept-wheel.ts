import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { metal, part, surface } from "./concept-geometry";

const turn = Math.PI * 2;

// Profiles are [radius, axial depth] in metres, measured from the hub.
function lathe(...profile: [number, number][]) {
  return new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), 80);
}

export function wheel(brake: boolean) {
  const { add, finish } = part();
  const graphite = metal(0x383c41);
  const turned = metal(0xb6b8bf, 0.27);
  if (brake) {
    add(metal(0x50545c, 0.44), lathe([0.04, 0.042], [0.204, 0.042], [0.204, 0.066], [0.04, 0.066]));
    add(graphite, lathe([0, 0.067], [0.097, 0.067], [0.097, 0.073], [0, 0.073]));
    const holes = new THREE.MeshBasicMaterial({ color: 0x141619, side: THREE.DoubleSide });
    for (let i = 0; i < 24; i++) {
      for (let j = 0; j < 3; j++) {
        add(holes, new THREE.CircleGeometry(0.005, 6).rotateX(-Math.PI / 2)
          .translate(0.147 + j * 0.02, 0.067, 0).rotateY(turn * (i + j * 0.18) / 24));
      }
    }
    add(metal(0xb64527, 0.35, 0.38), new RoundedBoxGeometry(0.083, 0.066, 0.197, 2, 0.027)
      .translate(0.165, 0.046, 0));
  } else {
    const rubber = metal(0x16171b, 0.79, 0.04);
    add(rubber, lathe([0.264,-0.117], [0.31,-0.134], [0.35,-0.12], [0.36,-0.096],
      [0.36,-0.065], [0.35,-0.062], [0.36,-0.056], [0.36,-0.009], [0.349,0], [0.36,0.009],
      [0.36,0.056], [0.35,0.062], [0.36,0.065], [0.36,0.096], [0.355,0.114],
      [0.346,0.125], [0.333,0.132], [0.32,0.135], [0.315,0.134], [0.313,0.136],
      [0.286,0.135], [0.277,0.131], [0.264,0.124]));
    add(graphite, lathe([0.274,-0.119], [0.274,0.122], [0.265,0.132], [0.245,0.123], [0.245,-0.119]));
    add(turned, lathe([0.275,0.124], [0.271,0.133], [0.263,0.133], [0.26,0.127]));
    add(graphite, lathe([0,0.081], [0.079,0.081], [0.069,0.105], [0,0.105]));
    add(turned, lathe([0.034,0.105], [0.032,0.109], [0.026,0.109], [0.026,0.105]));
    // Swept bifurcated spokes with milled faces and recessed side walls.
    for (let i = 0; i < 5; i++) {
      const angle = turn * i / 5;
      add(turned, new THREE.CylinderGeometry(0.009, 0.011, 0.014, 6)
        .translate(0.05, 0.107, 0).rotateY(angle + 0.56));
      for (const fork of [-1, 1]) {
        const spoke = (face: boolean) => surface(8, face ? 1 : 3, (u, v) => {
          const r = 0.05 + 0.212 * u;
          const theta = angle + u * 0.19 + fork * (0.125 + u ** 2 * 0.21);
          const edge = face ? v : v < 0.5 ? 0 : 1;
          const width = (0.016 - 0.007 * u) * (face ? 0.76 : 1);
          const a = theta + (edge * 2 - 1) * width / r;
          const recess = face ? 0 : v === 0 || v === 1 ? 0.028 : 0.004;
          return [r * Math.cos(a), 0.104 + 0.031 * Math.sin(u * 2.2) - recess, -r * Math.sin(a)];
        });
        add(graphite, spoke(false));
        add(turned, spoke(true));
      }
    }
  }
  return finish();
}
