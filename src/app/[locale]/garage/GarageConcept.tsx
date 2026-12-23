"use client";

import { useEffect, useRef } from "react";

import styles from "./garage.module.css";

export default function GarageConcept({ caption }: { caption: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const target = canvas.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!target || !window.WebGL2RenderingContext || motion.matches) return;
    const controller = new AbortController();
    const { signal } = controller;

    function usePoster() {
      controller.abort();
      target?.removeAttribute("data-rendered");
    }

    motion.addEventListener("change", usePoster, { signal });
    target.addEventListener("webglcontextlost", usePoster, { signal });
    import("./garage-concept-scene")
      .then(({ mountGarageConcept }) => { if (!signal.aborted) mountGarageConcept(target, signal); })
      .catch(usePoster);
    return usePoster;
  }, []);

  return (
    <figure className={styles.concept}>
      <div className={styles.conceptView} aria-hidden="true">
        <canvas className={styles.conceptCanvas} ref={canvas} />
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
