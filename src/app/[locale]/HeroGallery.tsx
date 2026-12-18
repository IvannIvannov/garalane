"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import ArrowIcon from "@/components/ArrowIcon/ArrowIcon";
import styles from "./page.module.css";

const photos = ["/pass.webp", "/detail.webp", "/interior.webp"];

type GalleryProps = {
  previous: string;
  next: string;
  drag: string;
  keyboard: string;
  views: readonly string[];
};

export default function HeroGallery({ previous, next, drag, keyboard, views }: GalleryProps) {
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    if (!element || !window.WebGL2RenderingContext) return;
    const context = element.getContext("webgl2", { alpha: true, antialias: true });
    if (!context) return;
    const controller = new AbortController();
    const fallback = () => {
      if (!controller.signal.aborted) {
        controller.abort();
        setReady(false);
      }
    };
    element.addEventListener("webglcontextlost", fallback, { signal: controller.signal });
    const geometry = fetch("/italia.glb", { signal: controller.signal }).then(response => {
      if (!response.ok) throw new Error("Vehicle not available");
      return response.arrayBuffer();
    });
    Promise.all([import("./vehicle-scene"), geometry])
      .then(([{ mountVehicle }, data]) => mountVehicle(context, data, controller.signal, () => setReady(true)))
      .catch(fallback);
    return () => controller.abort();
  }, []);

  function step(delta: number) {
    setIndex(current => (current + delta + photos.length) % photos.length);
  }

  return (
    <>
      <div className={styles.scene}>
        <Image src={photos[0]} alt="" fill preload unoptimized />
        <div className={styles.vehicle} hidden={index !== 0}>
          {!ready && <Image src="/italia-preview.webp" alt="" fill preload unoptimized />}
          <canvas ref={canvas} tabIndex={ready && !index ? 0 : -1}
            role="group" aria-label={views[0] + ". " + keyboard}
            aria-hidden={!ready || index !== 0} aria-keyshortcuts="ArrowLeft ArrowRight Home" />
        </div>
        {index > 0 && <Image key={index} src={photos[index]} alt="" fill unoptimized loading="eager" />}
      </div>
      <div className={styles.controls}>
        <button type="button" aria-label={previous} onClick={() => step(-1)}><ArrowIcon /></button>
        <button type="button" aria-label={next} onClick={() => step(1)}><ArrowIcon /></button>
        <span aria-live="polite" aria-atomic="true">
          0{index + 1}
          <span className={styles.track}><i style={{ width: (index + 1) * 100 / photos.length + "%" }} /></span>
          0{photos.length}
          <span className={styles.hidden}>{views[index]}</span>
        </span>
      </div>
      {ready && !index && <span className={styles.drag} aria-hidden="true">↔ &nbsp; {drag}</span>}
    </>
  );
}
