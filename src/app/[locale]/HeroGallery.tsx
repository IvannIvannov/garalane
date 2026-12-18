"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

import styles from "./page.module.css";

export default function HeroGallery() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
      });
    } catch {
      return;
    }

    renderer.setClearColor(0x000000, 0);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);

    camera.position.set(6.6, 2.6, 7.6);
    camera.lookAt(0, 0.7, 0);

    // Studio reflections.
    const environmentScene = new RoomEnvironment();
    const pmrem = new THREE.PMREMGenerator(renderer);

    const environment = pmrem.fromScene(environmentScene, 0.04);

    scene.environment = environment.texture;

    environmentScene.dispose();
    pmrem.dispose();

    // Lighting.
    const hemisphere = new THREE.HemisphereLight("#eef5ff", "#252e3a", 1.3);

    scene.add(hemisphere);

    const keyLight = new THREE.DirectionalLight("#ffffff", 2.6);

    keyLight.position.set(4, 7, 5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight("#b8d5ff", 1.5);

    fillLight.position.set(-5, 3, 5);
    scene.add(fillLight);

    const rearLight = new THREE.DirectionalLight("#e0eaff", 2.8);

    rearLight.position.set(-3, 5, -5);
    scene.add(rearLight);

    const vehicle = new THREE.Group();
    scene.add(vehicle);

    let disposed = false;
    let loaded = false;
    let visible = true;
    let frame = 0;
    let start = 0;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const materials = new Set<THREE.Material>();
    const geometries = new Set<THREE.BufferGeometry>();
    const textures = new Set<THREE.Texture>();

    function collectResources(object: THREE.Object3D) {
      object.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;

        geometries.add(child.geometry);

        const meshMaterials = Array.isArray(child.material)
          ? child.material
          : [child.material];

        for (const material of meshMaterials) {
          materials.add(material);

          for (const value of Object.values(material)) {
            if (value instanceof THREE.Texture) {
              textures.add(value);
            }
          }
        }
      });
    }

    function disposeResources() {
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      textures.forEach((texture) => texture.dispose());

      geometries.clear();
      materials.clear();
      textures.clear();
    }

    // Load the detailed vehicle model.
    const loader = new GLTFLoader();

    loader.setMeshoptDecoder(MeshoptDecoder);

    loader.load(
      "/hero-bmw.glb",

      (gltf) => {
        const car = gltf.scene;

        collectResources(car);

        if (disposed) {
          disposeResources();
          return;
        }

        car.traverse((object) => {
          if (!(object instanceof THREE.Mesh)) return;

          const list = Array.isArray(object.material)
            ? object.material
            : [object.material];

          for (const material of list) {
            if (!(material instanceof THREE.MeshStandardMaterial)) {
              continue;
            }

            const isPaint =
              material.name === "Mesheszx1Mtl" ||
              material.name === "Meshesbody151Mtl";

            if (isPaint) {
              material.color.set("#8293a8");
              material.metalness = 0.85;
              material.roughness = 0.24;

              if (material instanceof THREE.MeshPhysicalMaterial) {
                material.clearcoat = 1;
                material.clearcoatRoughness = 0.12;
              }
            }

            if (material.name === "Mesheslivery1Mtl") {
              material.visible = false;
            }

            material.needsUpdate = true;
          }
        });

        const bounds = new THREE.Box3().setFromObject(car);

        const size = bounds.getSize(new THREE.Vector3());
        const longest = Math.max(size.x, size.y, size.z);

        if (!longest) return;

        car.scale.multiplyScalar(4.8 / longest);

        car.updateMatrixWorld(true);

        const scaledBounds = new THREE.Box3().setFromObject(car);

        const center = scaledBounds.getCenter(new THREE.Vector3());

        car.position.x -= center.x;
        car.position.z -= center.z;
        car.position.y -= scaledBounds.min.y;

        vehicle.add(car);

        vehicle.rotation.y = Math.PI / 7;

        loaded = true;
        start = performance.now();

        resize();
        schedule();
      },

      undefined,

      (error) => {
        console.error("GARALANE vehicle loading error:", error);
      },
    );

    function resize() {
      if (!canvas) return;

      const width = canvas.clientWidth;
      const height = canvas.clientHeight;

      if (!width || !height) return;

      camera.aspect = width / height;

      const distance = camera.position.distanceTo(new THREE.Vector3(0, 0.7, 0));

      const span = Math.max(5.5, camera.aspect * 3.2);

      camera.fov = THREE.MathUtils.radToDeg(
        2 * Math.atan(span / (2 * distance * camera.aspect)),
      );

      camera.updateProjectionMatrix();

      renderer.setSize(width, height, false);

      renderer.render(scene, camera);
    }

    function animate(now: number) {
      frame = 0;

      if (disposed || !visible || !loaded) return;

      const elapsed = (now - start) / 1000;

      // Minimal automatic movement — no dragging or controls.
      vehicle.rotation.y =
        Math.PI / 7 +
        (reducedMotion.matches ? 0 : Math.sin(elapsed * 0.45) * 0.13);

      renderer.render(scene, camera);

      if (!reducedMotion.matches) {
        frame = requestAnimationFrame(animate);
      }
    }

    function schedule() {
      if (!frame && loaded && visible && !disposed) {
        frame = requestAnimationFrame(animate);
      }
    }

    function motionChanged() {
      cancelAnimationFrame(frame);
      frame = 0;
      schedule();
    }

    const resizeObserver = new ResizeObserver(resize);

    resizeObserver.observe(canvas);

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;

      if (visible) {
        schedule();
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });

    visibilityObserver.observe(canvas);

    reducedMotion.addEventListener("change", motionChanged);

    resize();

    return () => {
      disposed = true;

      cancelAnimationFrame(frame);

      resizeObserver.disconnect();
      visibilityObserver.disconnect();

      reducedMotion.removeEventListener("change", motionChanged);

      disposeResources();
      environment.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className={styles.vehicleStage}>
      <canvas
        ref={canvasRef}
        className={styles.vehicleCanvas}
        aria-hidden="true"
      />

      <a
        href="https://github.com/lukaizj/car-mod-saas/blob/main/public/models/ATTRIBUTION.md"
        target="_blank"
        rel="noreferrer"
        title="BMW M4 by SRT Performance, CC BY 4.0. Optimized by lukaizj. Paint adapted for GARALANE."
        style={{
          position: "absolute",
          bottom: 8,
          right: 12,
          color: "#a7b5c5",
          fontSize: "10px",
          opacity: 0.7,
        }}
      >
        3D model: SRT Performance · CC BY 4.0
      </a>
    </div>
  );
}
