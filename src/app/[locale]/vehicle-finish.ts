import * as THREE from "three";

// Large, cool softboxes create long highlights across the compound curves.
export function studio(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x263344);
  const plane = new THREE.PlaneGeometry();
  function panel(x: number, y: number, z: number, width: number, height: number, brightness: number) {
    const color = new THREE.Color(0xd4e7ff).multiplyScalar(brightness);
    const light = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ color }));
    light.position.set(x, y, z);
    light.lookAt(0, 0, 0);
    light.scale.set(width, height, 1);
    room.add(light);
  }

  panel(0, 7, 0, 15, 7, 1.6);
  panel(-7, 3, 0, 17, 3.8, 4);
  panel(7, 2, 0, 16, 1.3, 3);
  panel(0, 4, -7, 16, 3, 5);
  panel(0, 1.5, 7, 12, 0.8, 2);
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

export function paintVehicle(model: THREE.Group) {
  const paint = new THREE.MeshPhysicalMaterial({
    color: 0x99a6b5, metalness: 0.78, roughness: 0.29, clearcoat: 1, clearcoatRoughness: 0.09,
  });
  const graphite = new THREE.MeshStandardMaterial({ color: 0x696b70, metalness: 0.78, roughness: 0.26 });
  const windowGlass = new THREE.MeshStandardMaterial({ color: 0x0a121b, metalness: 0.56, roughness: 0.09, transparent: true, opacity: 0.36, depthWrite: false });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x141519, roughness: 0.73 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x92979d, metalness: 0.95, roughness: 0.22 });
  const red = new THREE.MeshStandardMaterial({ color: 0x380104, emissive: 0xd60007, emissiveIntensity: 1.3, roughness: 0.18 });
  const white = new THREE.MeshStandardMaterial({ color: 0xc3deff, emissive: 0xb5dcff, emissiveIntensity: 3, roughness: 0.13 });
  const black = new THREE.MeshStandardMaterial({ color: 0x121418, roughness: 0.42 });
  const accents = new THREE.MeshStandardMaterial({ color: 0xb6d330, metalness: 0.36, roughness: 0.32 });
  model.traverse(part => {
    if (!(part instanceof THREE.Mesh)) return;
    part.material.dispose();
    const name = part.name;
    if (name === "body") part.material = paint;
    else if (name === "glass") part.material = windowGlass;
    else if (name === "lights_red" || name === "brakes") part.material = red;
    else if (name === "lights" || name === "leds") part.material = white;
    else if (name.startsWith("tire")) part.material = rubber;
    else if (name.startsWith("rim") || name === "trim") part.material = graphite;
    else if (name.startsWith("centre")) part.material = accents;
    else if (/^(chrome|metal|brake|nuts)/.test(name)) part.material = metal;
    else part.material = black;
  });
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
  ctx.globalAlpha = 0.6;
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

// Render just the exterior below the horizon at low resolution. The mirrored
// camera keeps wheel contact points aligned even while the user is turning.
export function wetFloor(scene: THREE.Scene, car: THREE.Group) {
  car.traverse(part => {
    if (/^(body|rim|tire|lights|brakes|wheel)/.test(part.name)) part.layers.enable(1);
  });
  const mirror = new THREE.PerspectiveCamera();
  const target = new THREE.WebGLRenderTarget(256, 96);
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { reflection: { value: target.texture } },
    transparent: true, depthWrite: false, depthTest: true,
    vertexShader: `
      varying vec2 coord;
      void main() {
        coord = vec2(uv.x, 1.0 - uv.y);
        gl_Position = vec4(position.xy, 1.0, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D reflection;
      varying vec2 coord;
      void main() {
        float grain = fract(sin(dot(gl_FragCoord.xy, vec2(11.13, 63.18))) * 48234.7);
        vec2 p = coord + vec2(0.002, 0.026) * (grain - 0.5);
        vec4 reflected = (texture2D(reflection, p) * 2.0 +
          texture2D(reflection, p + vec2(0.0, 0.014)) +
          texture2D(reflection, p - vec2(0.0, 0.014))) * 0.25;
        gl_FragColor = vec4(reflected.rgb, reflected.a * 0.32 * (1.0 - smoothstep(0.7, 1.0, coord.y)));
        #include <colorspace_fragment>
      }`,
  }));
  surface.frustumCulled = false;
  surface.renderOrder = -2;
  scene.add(surface);
  return {
    render(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera) {
      mirror.copy(camera);
      mirror.layers.set(1);
      mirror.position.y *= -1;
      mirror.rotation.x *= -1;
      renderer.setRenderTarget(target);
      renderer.render(scene, mirror);
      renderer.setRenderTarget(null);
    },
    dispose() { target.dispose(); },
  };
}
