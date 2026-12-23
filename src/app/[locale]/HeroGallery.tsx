"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./page.module.css";

export default function HeroGallery() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const element = canvas.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const controller = new AbortController();
    const { signal } = controller;

    function showPoster() {
      if (signal.aborted) return;
      controller.abort();
      setStill(true);
    }

    if (!element || reduced.matches || !window.WebGL2RenderingContext) {
      showPoster();
      return;
    }
    reduced.addEventListener("change", showPoster, { signal });
    element.addEventListener("webglcontextlost", showPoster, { signal });
    import("./vehicle-scene")
      .then(({ mountVehicle }) => mountVehicle(element, signal))
      .catch(showPoster);
    return () => controller.abort();
  }, []);

  return (
    <div className={styles.vehicleStage} aria-hidden="true">
      {still ? <div className={styles.still} /> : <canvas ref={canvas} className={styles.vehicleCanvas} />}
      <noscript><div className={styles.still} /></noscript>
    </div>
  );
}
