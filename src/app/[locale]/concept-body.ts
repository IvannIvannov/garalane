import * as THREE from "three";
import { lerp, line, metal, part, smoothstep, surface, type Point } from "./concept-geometry";

const nose = -2.25;
const tail = 2.23;
const floor = 0.145;
const front = -1.155;
const rear = 1.495;
const paint = () => new THREE.MeshPhysicalMaterial({
  color: 0x565c63, metalness: 0.81, roughness: 0.255, clearcoat: 0.69,
  clearcoatRoughness: 0.145, side: THREE.DoubleSide,
});
const inset = () => new THREE.MeshBasicMaterial({ color: 0x07090c, side: THREE.DoubleSide });
const glass = () => metal(0x121a24, 0.12, 0.72);
const bump = (x: number) => Math.exp(-x * x);
const sample = (fn: (t: number) => Point) => Array.from({ length: 33 }, (_, i) => fn(i / 32));

// All panels share the same shoulder line, wheel centres and swept nose.
// z runs down the spine, q is the signed fraction of the half-width.
function width(z: number) {
  return 0.907 + 0.08 * bump((z - front) / 0.68) + 0.113 * bump((z - rear) / 0.72)
    - 0.052 * bump((z - nose) / 0.28) - 0.04 * bump((z - tail) / 0.24);
}

function sweep(z: number, q: number) {
  return z + q ** 4 * (0.324 * bump((z - nose) / 0.63) - 0.2 * bump((z - tail) / 0.4));
}

function shoulder(z: number) {
  return 0.765 + 0.055 * bump((z - front) / 0.53) + 0.114 * smoothstep(z, 0.3, 1.68)
    - 0.157 * bump((z - nose) / 0.59);
}

function deck(q: number, z: number): Point {
  const centre = 0.805 + 0.084 * smoothstep(z, 0, 1.98) - 0.245 * bump((z - nose) / 0.83);
  const ridge = bump((Math.abs(q) - 0.842) / 0.146);
  const y = lerp(centre, shoulder(z), q ** 2) + (0.019 + 0.062 * smoothstep(z, nose, -1.28)) * (ridge - q ** 8 * bump(0.158 / 0.146));
  return [q * width(z), y, sweep(z, q)];
}

function flank(side: number, z: number, y: number, offset = 0): Point {
  const v = (y - floor) / (shoulder(z) - floor);
  const waist = bump((z - 0.28) / 0.82);
  const relief = 0.017 * Math.sin(v * Math.PI) - 0.054 * (1 - v) ** 4
    - waist * 0.095 * bump((v - 0.13 - 0.09 * z) / 0.28)
    + 0.028 * bump((v - 0.91) / 0.148) - 0.028 * bump(0.09 / 0.148) * v;
  return [side * (width(z) + relief + offset), y, sweep(z, 1)];
}

export function fender(side: number, axle: number) {
  const { add, finish } = part();
  const color = paint();
  const lining = inset();
  const radius = 0.393;
  const start = axle === front ? nose : 0.86;
  const end = axle === front ? -0.622 : tail;
  // Follow the wheel opening in polar coordinates to keep a clean rolled edge.
  const arch = (u: number, r: number): [number, number] => {
    const theta = Math.PI * u;
    return [axle - r * Math.cos(theta), 0.36 + r * Math.sin(theta)];
  };
  add(color, surface(52, 16, (u, v) => {
    const [z, y] = arch(u, radius);
    return flank(side, z, lerp(y, shoulder(z), v));
  }));
  add(color, surface(52, 3, (u, v) => {
    const [z, y] = arch(u, radius - v * 0.012);
    return flank(side, z, y, -0.015 * v * v);
  }));
  add(lining, surface(52, 1, (u, v) => {
    const [z, y] = arch(u, radius - 0.012);
    return flank(side, z, y, -0.014 - 0.43 * v);
  }));
  for (const [a, b] of [[start, axle - radius], [axle + radius, end]]) {
    add(color, surface(22, 24, (u, v) => {
      const z = lerp(a, b, u);
      return flank(side, z, lerp(floor, shoulder(z), v));
    }));
  }
  if (axle === front) {
    add(metal(0x282e37, 0.36), surface(20, 3, (u, v) => {
      const z = lerp(nose, axle - radius, u);
      const [x,, depth] = flank(side, z, floor);
      return [x * (1 + 0.035 * v), floor - 0.035 * v, depth - (1 - u) ** 3 * v * 0.095];
    }));
  }
  // Scoop air behind the doors, under a narrow painted flying buttress.
  if (axle === rear) {
    const duct = (u: number, v: number, d = 0.006) => {
      const z = 0.865 + u * (0.117 + 0.078 * v);
      return flank(side, z, 0.255 + 0.122 * u + (0.438 - 0.075 * u) * v, d);
    };
    add(lining, surface(12, 14, duct));
    add(color, surface(10, 14, (u, v) => {
      const [x, y, z] = duct(1, v);
      return [x + side * (0.046 * (1 - u) * Math.sin(Math.PI * v) - u * 0.009), y, z + u * 0.06];
    }));
    const fin = metal(0x44484e);
    for (const u of [0.35, 0.62, 0.86]) add(fin, line(sample(v => duct(u, v, 0.012)), 0.006));
  }
  return finish();
}

export function wordmark() {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 304;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(8, 8);
  ctx.strokeStyle = ctx.fillStyle = "#a7c6e5";
  ctx.lineWidth = 2.7;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.save();
  ctx.translate(3, 3);
  ctx.scale(32 / 38, 32 / 38);
  ctx.stroke(new Path2D("M5 29V16.5L19 5L33 16.5V29 M12 29L19 15L26 29 M19 23V32"));
  ctx.restore();
  ctx.font = '760 25px system-ui, "Segoe UI", sans-serif';
  ctx.letterSpacing = "-1.875px";
  ctx.fillStyle = "#f5f5f2";
  ctx.fillText("garalane", 44, 27);
  ctx.fillStyle = "#a7c6e5";
  ctx.fillText(".", 44 + ctx.measureText("garalane").width, 27);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function door(side: number, map: THREE.Texture) {
  const { add, finish } = part();
  const seam = inset();
  const panel = (u: number, v: number) => {
    const z = lerp(-0.622, 0.86, u);
    return flank(side, z, lerp(floor, shoulder(z), v));
  };
  add(paint(), surface(54, 28, panel));
  for (const edge of [0, 1]) add(seam, line(sample(v => panel(edge, v)), 0.005));
  add(seam, line(sample(u => panel(u, 0.075)), 0.005));
  add(seam, line([flank(side, 0.52, 0.718), flank(side, 0.68, 0.725)], 0.014));
  add(metal(0x747981), line([flank(side, 0.53, 0.72, 0.011), flank(side, 0.675, 0.727, 0.011)], 0.006));
  // Reverse the longitudinal UV on the passenger door, keeping both readable.
  const decal = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false,
    side: THREE.DoubleSide, toneMapped: false });
  add(decal, surface(36, 12, (u, v) => {
    const z = 0.062 - side * (u - 0.5) * 1.055;
    return flank(side, z, 0.51 + (v - 0.5) * 0.264 + 0.023 * z, 0.003);
  }));
  return finish();
}

export function sill(side: number) {
  const { add, finish } = part();
  const edge = (u: number, v: number): Point => {
    const z = lerp(front + 0.394, rear - 0.394, u);
    const kick = u ** 5;
    return [side * (0.949 - 0.065 * Math.sin(Math.PI * u) - 0.091 * v + 0.057 * kick),
      0.111 + v * (0.075 + 0.131 * kick), z];
  };
  add(metal(0x262b30), surface(34, 3, edge));
  add(metal(0x808a94), line(sample(u => edge(u, 0)), 0.009));
  return finish();
}

export function deckPanel(hood: boolean) {
  const { add, finish } = part();
  const color = paint();
  const seam = inset();
  const panel = (u: number, v: number) => deck(u * 2 - 1, hood ? lerp(nose, -0.62, v) : lerp(-0.62, tail, v));
  add(color, surface(68, 54, panel));
  if (hood) {
    for (const side of [-1, 1]) {
      add(seam, line(sample(t => deck(side * (0.48 + t * 0.22), lerp(-2.141, -0.7, t))), 0.004));
    }
    add(seam, line(sample(t => deck(0.48 * (t * 2 - 1), -2.141)), 0.004));
  }
  return finish();
}

export function mirror(side: number) {
  const { add, finish } = part();
  add(metal(0x232833), line([[side * 0.86, 0.79, -0.48], [side * 0.972, 0.866, -0.405],
    [side * 1.033, 0.878, -0.39]], 0.021));
  add(paint(), new THREE.SphereGeometry(1, 24, 14).scale(0.126, 0.05, 0.066)
    .rotateZ(0.12 * side).translate(side * 1.026, 0.911, -0.403));
  add(glass(), new THREE.SphereGeometry(1, 20, 10).scale(0.122, 0.048, 0.023)
    .rotateZ(0.12 * side).translate(side * 1.026, 0.9, -0.369));
  return finish();
}

// A continuous canopy defines the roof, raked windscreen and fastback.
// The glass and pillars are cut out of that profile as separate pieces.
function canopy(q: number, t: number): Point {
  const z = lerp(-1.068 + 0.41 * q * q, 1.77 - 0.17 * q * q, t);
  const arch = Math.sin(Math.PI * t);
  const w = 0.802 - 0.183 * arch - 0.085 * t;
  const x = q * w;
  const start = -1.068 + 0.41 * q * q;
  const end = 1.77 - 0.17 * q * q;
  const base = lerp(deck(q * 0.802 / width(start), start)[1], deck(q * 0.717 / width(end), end)[1], t);
  const y = base + (0.66 - 0.368 * t - 0.11 * q ** 4) * arch;
  return [x, y + 0.004, z];
}

function windowSide(side: number, t: number, v: number): Point {
  const [x, y, z] = canopy(side, t);
  const baseX = 0.802 + 0.056 * Math.sin(Math.PI * t) - 0.085 * t;
  const baseY = deck(baseX / width(z), z)[1];
  return [lerp(side * baseX, x, v ** 1.42), lerp(baseY, y, v), z];
}

export function cabin(windows: boolean) {
  const { add, finish } = part();
  const color = paint();
  const tint = glass();
  const gasket = inset();
  const roof = (u: number, v: number) => canopy(u * 2 - 1, v);
  if (windows) {
    add(tint, surface(44, 26, (u, v) => roof(u, 0.31 * v)));
    add(tint, surface(44, 28, (u, v) => roof(u, 0.61 + 0.39 * v)));
    for (const t of [0.31, 0.61]) add(gasket, line(sample(u => roof(u, t)), 0.009));
  } else {
    add(color, surface(44, 24, (u, v) => roof(u, 0.31 + v * 0.3)));
  }
  for (const side of [-1, 1]) {
    const end = (v: number) => 0.794 - 0.192 * v - 0.033 * v ** 6;
    if (windows) {
      add(tint, surface(46, 18, (u, v) => windowSide(side, lerp(0.055, end(v), u), v)));
      add(gasket, line(sample(u => windowSide(side, lerp(0.055, end(0), u), 0)), 0.012));
      add(gasket, line(sample(v => windowSide(side, end(v), v)), 0.01));
      add(gasket, line(sample(v => windowSide(side, 0.61 - 0.105 * v, v)), 0.014));
    } else {
      add(gasket, surface(10, 10, (u, v) => windowSide(side, 0.055 * u, v)));
      add(color, surface(32, 18, (u, v) => windowSide(side, lerp(end(v), 1, u), v)));
      add(color, line(sample(t => canopy(side, t)), 0.019));
      add(gasket, surface(3, 26, (u, v) => {
        const [x, y, z] = canopy(side * (0.952 + u * 0.048), 0.31 * v);
        return [x, y + 0.004, z];
      }));
    }
  }
  return finish();
}

// The LED blades, ducts and splitter follow the bumper's horizontal wrap.
function fascia(z: number, q: number, v: number, depth = 0): Point {
  const [, top, edge] = deck(q, z);
  const [x, y] = flank(1, z, lerp(floor, top, v));
  const chin = (1 - q ** 2) * (0.049 * Math.sin(v * Math.PI) - 0.04 * (1 - v) ** 4);
  return [q * x, y, edge + Math.sign(z) * (chin + depth)];
}

export function bumper(back: boolean) {
  const { add, finish } = part();
  const z = back ? tail : nose;
  const black = inset();
  const carbon = metal(0x282e37, 0.36);
  const color = paint();
  add(color, surface(72, 22, (u, v) => fascia(z, u * 2 - 1, v)));
  add(carbon, surface(72, 4, (u, v) => {
    const [x,, depth] = fascia(z, u * 2 - 1, 0, v * (back ? 0.042 : 0.095));
    return [x * (1 + 0.035 * v), 0.112 + 0.036 * (1 - v) ** 1.6 + 0.017 * (u * 2 - 1) ** 2, depth];
  }));
  add(metal(0x181a1d), surface(72, 2, (u, v) => {
    const [x,, end] = fascia(z, u * 2 - 1, 0, back ? 0.042 : 0.095);
    return [x * 1.035, 0.113 + 0.017 * (u * 2 - 1) ** 2 - 0.025 * v, end];
  }));
  if (back) {
    add(black, surface(50, 2, (u, v) => fascia(z, 1.94 * u - 0.97, 0.61 + 0.22 * v, 0.006)));
    add(new THREE.MeshBasicMaterial({ color: 0xb51b19, side: THREE.DoubleSide }),
      surface(50, 1, (u, v) => fascia(z, 1.88 * u - 0.94, 0.751 + 0.03 * v, 0.013)));
  } else {
    const intake = (u: number, v: number, d = 0.009) =>
      fascia(nose, (u * 2 - 1) * (0.645 - 0.153 * v), 0.059 + 0.424 * v, d);
    add(black, surface(34, 10, intake));
    for (let i = 1; i < 7; i++) add(carbon, line(sample(t => intake(t, i / 7, 0.016)), 0.006));
    add(carbon, line(sample(t => intake(t, 1, 0.02)), 0.015));
    for (const side of [-1, 1]) {
      const scoop = (u: number, v: number, d = 0.01) => fascia(nose,
        side * lerp(0.71 - 0.14 * v, 0.953 + 0.028 * v, u), 0.07 + (0.39 + 0.14 * u) * v, d);
      add(black, surface(18, 12, scoop));
      for (let i = 1; i < 5; i++) add(carbon, line(sample(t => scoop(t, i / 5, 0.024)), 0.009));
      add(color, surface(6, 14, (u, v) => scoop(-0.15 + 0.15 * u, v, 0.018 + 0.02 * Math.sin(u * 2.2))));
      add(carbon, line(sample(v => scoop(1, v, 0.011)), 0.008));
    }
  }
  return finish();
}

export function lamp(side: number) {
  const { add, finish } = part();
  const leds = [];
  const blade = (u: number, v: number, d = 0.013): Point => {
    const q = 0.294 + 0.688 * u + 0.015 * v;
    const [x,, z] = fascia(nose, side * q, 0.63 + 0.1 * u + 0.2 * v, d);
    return [x, 0.41 + 0.04 * u + 0.039 * u * u + (0.063 + 0.028 * u) * v, z];
  };
  add(inset(), surface(36, 6, blade));
  add(metal(0x5c636b), line(sample(t => blade(t, 1, 0.016)), 0.006));
  for (let i = 0; i < 5; i++) {
    const led = metal(0x545e6d, 0.18);
    led.emissive.set(0xdceeff);
    led.emissiveIntensity = 0;
    leds.push(led);
    add(led, surface(9, 2, (u, v) => blade(0.036 + (i + u * 0.991) * 0.185, 0.62 + v * 0.195, 0.022)));
    if (i > 0) add(led, surface(6, 2, (u, v) => blade(0.051 + (i + u * 0.74 - v * 0.1) * 0.185,
      0.15 + v * 0.17, 0.021)));
  }
  return { group: finish(), leds, point: blade(0.605, 0.47, 0.044) };
}
