import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { contactShadow, paintVehicle, studio, wetFloor } from "./vehicle-finish";

export async function mountVehicle(
  context: WebGL2RenderingContext,
  data: ArrayBuffer,
  signal: AbortSignal,
  ready: () => void,
) {
  signal.throwIfAborted();
  const canvas = context.canvas as HTMLCanvasElement;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene: car } = await loader.parseAsync(data, "");
  signal.throwIfAborted();

  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 35);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const shadow = contactShadow();
  const env = studio(renderer);
  scene.environment = env.texture;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  paintVehicle(car);
  car.position.y = -new THREE.Box3().setFromObject(car, true).min.y;
  const turntable = new THREE.Group();
  turntable.add(car, shadow);
  scene.add(turntable);
  const floor = wetFloor(scene, car);

  const start = 2.26;
  let target = start;
  let angle = reduced.matches ? start : start - 0.53;
  let lift = reduced.matches ? 0 : 0.5;
  let pointer: number | null = null;
  let previousX = 0;
  let frame = 0;
  let lastTime = 0;
  let visible = false;
  let first = true;
  let loaded = false;

  function schedule() {
    if (visible && !frame && !signal.aborted) frame = requestAnimationFrame(render);
  }

  function render(now: number) {
    frame = 0;
    if (!visible || signal.aborted) return;
    const dt = loaded ? Math.min(0.095, (now - lastTime) / 1000) : 0;
    lastTime = now;
    const speed = pointer !== null ? 26 : first ? 2.6 : 8;
    const blend = reduced.matches ? 1 : 1 - Math.exp(-dt * speed);
    angle += (target - angle) * blend;
    lift *= 1 - blend;
    turntable.rotation.y = angle;
    const distance = 8.6 + lift;
    camera.position.set(0, 1.65 + lift, distance);
    camera.lookAt(0, 0.75, 0);
    // Keep the entire turntable inside the available horizontal space.
    const span = Math.max(5.24, camera.aspect * 2.65);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(span / (2 * 8.6 * camera.aspect)));
    camera.updateProjectionMatrix();
    floor.render(renderer, camera);
    renderer.render(scene, camera);
    if (!loaded) {
      loaded = true;
      ready();
    }
    if (Math.abs(target - angle) > 0.0008 || lift > 0.001) schedule();
    else first = false;
  }

  const size = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(Math.max(1.25, window.devicePixelRatio), 2, Math.sqrt(1100000 / (width * height))));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    schedule();
  });
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  size.observe(canvas);
  visibility.observe(canvas);

  canvas.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    pointer = event.pointerId;
    first = false;
    previousX = event.clientX;
    target = angle;
  }, { signal });
  canvas.addEventListener("pointermove", event => {
    if (pointer !== event.pointerId) return;
    target += (event.clientX - previousX) * Math.PI * 1.6 / canvas.clientWidth;
    previousX = event.clientX;
    schedule();
  }, { signal });
  canvas.addEventListener("lostpointercapture", () => { pointer = null; }, { signal });
  canvas.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight", "Home"].includes(event.key)) return;
    event.preventDefault();
    first = false;
    target = event.key === "Home"
      ? angle + Math.atan2(Math.sin(start - angle), Math.cos(start - angle))
      : target + (event.key === "ArrowRight" ? 1 : -1) * Math.PI / 8;
    schedule();
  }, { signal });

  signal.addEventListener("abort", () => {
    size.disconnect();
    visibility.disconnect();
    cancelAnimationFrame(frame);
    shadow.material.map?.dispose();
    scene.traverse(object => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        object.material.dispose();
      }
    });
    floor.dispose();
    env.dispose();
    renderer.dispose();
  }, { once: true });
}
