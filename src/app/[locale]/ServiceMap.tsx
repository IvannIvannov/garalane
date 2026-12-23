"use client";

import { useEffect, useRef, type CSSProperties } from "react";

import ArrowIcon from "@/components/ArrowIcon/ArrowIcon";

import styles from "./ServiceMap.module.css";

const width = 560;
const height = 380;

const points = [
  { key: "repair", x: 113, y: 82, icon: "M20 5.5a5 5 0 0 1-6.2 6.2l-7.5 7.5a2 2 0 0 1-2.8-2.8l7.5-7.5A5 5 0 0 1 17.2 3l-2.8 2.8.8 2.9 2.9.8L20 5.5Z" },
  { key: "detailing", x: 301, y: 70, icon: "M12 2.8C10 6 6.1 10.1 6.1 14.6a5.9 5.9 0 0 0 11.8 0C17.9 10.1 14 6 12 2.8ZM9 15a3 3 0 0 0 3 3" },
  { key: "tires", x: 188, y: 200, icon: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10ZM12 7v5l-4.3 2.5M12 12l4.3 2.5" },
  { key: "parts", x: 345, y: 276, icon: "m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5M12 12 4 7.5m8 4.5v9M8 5.25l8 4.5" },
  { key: "specialists", x: 478, y: 182, icon: "m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z" },
] as const;

type Props = {
  title: string;
  note: string;
  business: string;
  categories: Record<(typeof points)[number]["key"], string>;
};

const river = "M433-20C437 31 387 62 400 112c10 39 61 48 59 82-2 34-51 49-46 93 4 36 51 60 58 113";

const avenues = [
  "M-12 117H149Q179 117 202 99l41-31q29-22 60-22h284",
  "M-12 235h102c42 0 61-5 98-30l52-34q32-20 65-20h99q39 0 66-12l46-22q20-10 57-10",
  "M-12 337h193q39 0 63-17l29-21q31-23 74-23h93q42 0 78-25l54-38",
  "M152-12v93q0 34 15 56l21 32q10 16 0 36l-27 53q-12 23-12 49v91",
  "M317-12v93q0 34-17 63l-15 26q-13 25 4 54l52 74q17 24 17 61v42",
];

const sideStreets = [
  "M-10 58h167M-10 178h204M-10 285h161",
  "M46-10v390M100-10v242m0 53v105",
  "M203-10v109m31-30V-8m40 8v51",
  "M218 88l21 31q9 14 9 27v18m73-79h74",
  "M352-10v55m19 41v65m-57-32h65l20-10",
  "M316 151v54q0 21 13 40l23 32m-63-53h106l39-19",
  "M205 195l20 38q12 22 7 47l-7 50v58m-70-93h74q24 0 44 5",
  "M-8 369h243m61-85v101m45-87 78 1m-61 52h78",
  "M460-10v59q0 23-12 36l-27 30",
  "M511-10v106q0 17 8 26l49 43m-130-79h138",
  "M468 138v43q0 19 13 33l33 38q17 21 17 46v98",
  "M469 178h101m-90 36h93m-92 59v44q0 22-10 32m-26-26h123m-96 35h95",
];

function Streets() {
  return (
    <svg className={styles.streets} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <g className={styles.blocks}>
        <path d="M56 68h34v37H56z M109 68h34v37h-34z M55 128h34v39H55z M110 129h38l22 38h-60z M57 188h31v34H57z M54 296h38v30H54z M110 296h28v30h-28z" />
        <path d="M163 18h29v32h-29z M164 57h28v37l-23 12q-5-8-5-22z M210 14h17v54l-17 12z M242 15h23v36l-23 13z" />
        <path d="m205 119 25-16 7 24v24l-29 17-11-18z M254 79l25-16h24v30l-11 21-35 22-7-32z M334 59h54l-3 15h-53z M329 95h32v17h-36z M321 128h40v15h-45z" />
        <path d="M108 188h61l-38 28h-23z M170 251l14-28 25-15 9 28-29 22z M169 272l46-15-1 24h-50z M165 305h48l-4 18h-46z M245 336l26-19 14-1v22l-40 1z M308 339l26-24 13 34-39 1z" />
        <path d="M326 159h59v23l15 10-28 19h-44z M340 235h47l21-10-19 34h-34z M369 289h33l9 23 14 21h-61z" />
        <path d="M469 57h26v23h-35z M521 31h37v45h-37z M479 147l24-12 13 11h30v20h-64z M487 186h43v17h-33z M505 270l15 16v25h-27v-35z M538 281h29v30h-27z M493 333h27v15h-28z" />
      </g>
      <g className={styles.parks}>
        <path d="M109 246h37l-7 15-2 15h-27z M244 174l29-17-12 30 9 21-40 5-9-24z M454 290l17-4v24h-26l-8-11z" />
        <path d="M63 81h19 M118 81h16 M247 182l-5 20 M351 166v28 M370 166v24 M65 311h17 M495 156h34" />
      </g>
      <path d={river} className={styles.riverBank} />
      <path d={river} className={styles.river} />
      <g className={styles.sideStreets}>
        {sideStreets.map(d => <path key={d} d={d} />)}
      </g>
      <g className={styles.avenues}>
        {avenues.map(d => <path key={d} d={d} />)}
      </g>
    </svg>
  );
}

export default function ServiceMap({ title, note, business, categories }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      map.dataset.motion = "playing";
      observer.disconnect();
    }, { threshold: 0.3 });

    map.dataset.motion = "waiting";
    observer.observe(map);
    return () => observer.disconnect();
  }, []);

  return (
    <figure className={styles.card}>
      <figcaption className={styles.caption}>
        <span className={styles.title}>{title}</span>
        <span className={styles.note}>{note}</span>
      </figcaption>
      <div className={styles.map} ref={mapRef} aria-hidden="true">
        <Streets />
        {points.map(({ key, x, y, icon }, index) => (
          <div
            className={styles.marker}
            key={key}
            style={{
              left: `${100 * x / width}%`,
              top: `${100 * y / height}%`,
              "--delay": `${160 + index * 440}ms`,
            } as CSSProperties}
          >
            <span className={styles.pin}>
              <svg className={styles.icon} viewBox="0 0 24 24">
                <path d={icon} />
              </svg>
              <svg className={styles.check} viewBox="0 0 12 12">
                <path d="m3.3 6.1 1.8 1.8 3.6-3.8" />
              </svg>
            </span>
            <span className={styles.category}>{categories[key]}</span>
          </div>
        ))}
      </div>
      <a className={styles.businessLink} href="#business">
        {business}
        <ArrowIcon />
      </a>
    </figure>
  );
}
