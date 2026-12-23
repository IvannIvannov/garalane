import * as THREE from "three";

// Large, cool softboxes create long highlights across the compound curves.
export function studio(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x1c232b);
  const plane = new THREE.PlaneGeometry();
  function panel(x: number, y: number, z: number, width: number, height: number, brightness: number) {
    const color = new THREE.Color(0xf1f6ff).multiplyScalar(brightness);
    const light = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ color }));
    light.position.set(x, y, z);
    light.lookAt(0, 0, 0);
    light.scale.set(width, height, 1);
    room.add(light);
  }

  panel(0, 7, 0, 15, 7, 1.6);
  panel(-7, 3, 0, 17, 2.4, 3.1);
  panel(7, 2, 0, 16, 1.3, 3);
  panel(0, 4, -7, 16, 2.1, 3.5);
  panel(0, 1.5, 7, 12, 0.8, 2);
  panel(-6, -2, 0, 15, 0.68, 0.88);
  panel(-3, 6, 6, 15, 0.65, 3.4);
  panel(0, -6, 0, 20, 20, 0.16);
  panel(7, -0.5, 1, 13, 0.35, 0.95);
  panel(-7, 0.4, -1, 11, 0.45, 1.6);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(room, 0.025, 0.1, 50, { size: 128 });
  pmrem.dispose();
  plane.dispose();
  for (const light of room.children) {
    if (light instanceof THREE.Mesh) light.material.dispose();
  }
  return environment;
}

// A soft footprint moves with the chassis, with denser contact at each tire.
export function contactShadow() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(128, 128);
  ctx.translate(2, 3);
  function patch(width: number, length: number, blur: number) {
    ctx.filter = `blur(${blur}px)`;
    ctx.fillRect(-width / 2, -length / 2, width, length);
  }
  ctx.globalAlpha = 0.52;
  patch(2.2, 4.6, 32);
  ctx.globalAlpha = 1;
  patch(1.78, 4.15, 13);
  ctx.filter = "blur(4px)";
  for (const x of [-0.82, 0.82]) {
    for (const z of [-1.16, 1.5]) ctx.fillRect(x - 0.19, z - 0.19, 0.38, 0.38);
  }
  const map = new THREE.CanvasTexture(canvas);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4, 6), new THREE.MeshBasicMaterial({
    map, transparent: true, depthWrite: false, toneMapped: false,
  }));
  shadow.rotation.x = -Math.PI / 2;
  return shadow;
}


// Small lens highlights sit on the projectors. Their halos are local to the
// lenses, so the rest of the studio keeps its original exposure.
export function headlights(points: [number, number, number][]) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const halo = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  halo.addColorStop(0, "white");
  halo.addColorStop(0.13, "#f5fbff");
  halo.addColorStop(0.21, "#b8dcff99");
  halo.addColorStop(0.45, "#9acbff28");
  halo.addColorStop(1, "#9bcfff00");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 128, 128);
  const lens = new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(canvas), blending: THREE.AdditiveBlending,
    depthWrite: false, toneMapped: false,
  });
  const group = new THREE.Group();
  for (const point of points) {
    const lamp = new THREE.Sprite(lens);
    lamp.scale.set(0.39, 0.23, 1);
    lamp.position.set(...point);
    lamp.renderOrder = 5;
    group.add(lamp);
  }
  // Soft pools of reflected light on the studio floor, below each lamp.
  const pool = document.createElement("canvas");
  pool.width = pool.height = 128;
  const surface = pool.getContext("2d")!;
  const falloff = surface.createRadialGradient(64, 64, 0, 64, 64, 64);
  falloff.addColorStop(0, "#abc9ee55");
  falloff.addColorStop(0.5, "#a9c5e719");
  falloff.addColorStop(1, "#a9c5e700");
  surface.fillStyle = falloff;
  surface.fillRect(0, 0, 128, 128);
  const spill = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(pool), transparent: true, depthWrite: false, toneMapped: false,
  });
  const patch = new THREE.PlaneGeometry(1.05, 2.35);
  for (const side of [-1, 1]) {
    const light = new THREE.Mesh(patch, spill);
    light.rotation.x = -Math.PI / 2;
    light.position.set(side * 0.68, 0.005, -2.72);
    light.renderOrder = 1;
    group.add(light);
  }
  return { group, lens, spill };
}
