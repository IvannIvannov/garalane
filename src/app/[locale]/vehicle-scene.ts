import * as THREE from "three";
import { studio } from "./vehicle-finish";
import { assemble, duration } from "./vehicle-assembly";

export function mountVehicle(canvas: HTMLCanvasElement, signal: AbortSignal) {
  signal.throwIfAborted();

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 35);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  const environment = studio(renderer);
  scene.environment = environment.texture;
  let frame = 0;
  let time = 0;
  let last: number | undefined;
  let visible = false;
  const interval = 1000 / 60;
  let nextDraw = 0;

  function schedule() {
    if (visible && !frame && !signal.aborted) frame = requestAnimationFrame(render);
  }

  function render(now: number) {
    frame = 0;
    if (!visible || signal.aborted) return;
    // Limit GPU work on high-refresh screens without slowing the sequence.
    if (last !== undefined && time < duration && now + 0.5 < nextDraw) {
      schedule();
      return;
    }
    if (last === undefined || now - nextDraw >= interval) nextDraw = now;
    nextDraw += interval;
    if (last !== undefined) time = Math.min(duration, time + (now - last) / 1000);
    last = now;
    update(time, camera);
    renderer.render(scene, camera);
    if (time < duration) schedule();
  }

  const size = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    nextDraw = 0;
    renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio, 1.4), 2, Math.sqrt(1050000 / (width * height))));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(5.18 / (2 * 8.6 * camera.aspect)));
    camera.updateProjectionMatrix();
    schedule();
  });
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = undefined;
    schedule();
  });
  signal.addEventListener("abort", () => {
    size.disconnect();
    visibility.disconnect();
    cancelAnimationFrame(frame);
    scene.traverse(object => {
      if (object instanceof THREE.Mesh || object instanceof THREE.Sprite) {
        object.geometry.dispose();
        object.material.map?.dispose();
        object.material.dispose();
      }
    });
    environment.dispose();
    renderer.dispose();
  }, { once: true });

  const update = assemble(scene);
  document.addEventListener("visibilitychange", () => { last = undefined; }, { signal });
  size.observe(canvas);
  visibility.observe(canvas);
}
