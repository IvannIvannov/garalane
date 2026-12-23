import * as THREE from "three";

import { assemble, duration } from "../vehicle-assembly";
import { studio } from "../vehicle-finish";

export function mountGarageConcept(canvas: HTMLCanvasElement, signal: AbortSignal) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 35);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const environment = studio(renderer);
  scene.environment = environment.texture;
  const pose = assemble(scene);
  const target = new THREE.Vector3(0, .62, -.162);
  const cameraHome = new THREE.Vector3();
  pose(duration, camera);
  cameraHome.copy(camera.position);

  const tilt = new THREE.Vector3(0, 1, 0);
  let frame = 0;
  let start: number | undefined;
  let settled = false;
  let visible = false;

  function schedule() {
    if (!frame && visible && !signal.aborted) frame = requestAnimationFrame(render);
  }

  function render(now: number) {
    frame = 0;
    start ??= now;
    const time = Math.min(1, (now - start) / 1400);
    settled ||= time === 1;
    camera.position.copy(cameraHome).applyAxisAngle(tilt, .12 * (1 - time) ** 3);
    camera.lookAt(target);
    renderer.render(scene, camera);
    canvas.dataset.rendered = "true";
    if (!settled) schedule();
  }

  const size = new ResizeObserver(() => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(500000 / (width * height))));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(5.18 / (2 * 8.6 * camera.aspect)));
    camera.updateProjectionMatrix();
    schedule();
  });

  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) schedule();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });

  signal.addEventListener("abort", () => {
    size.disconnect();
    visibility.disconnect();
    cancelAnimationFrame(frame);
    const resources = new Set<{ dispose: () => void }>();
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh || object instanceof THREE.Sprite)) return;
      if (object instanceof THREE.Mesh) resources.add(object.geometry);
      resources.add(object.material);
      if (object.material.map) resources.add(object.material.map);
    });
    resources.forEach((resource) => resource.dispose());
    environment.dispose();
    renderer.dispose();
  }, { once: true });

  size.observe(canvas);
  visibility.observe(canvas);
}
