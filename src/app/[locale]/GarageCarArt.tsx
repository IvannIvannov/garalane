import styles from "./page.module.css";

export default function GarageCarArt() {
  return (
    <svg viewBox="0 0 680 360" fill="none" focusable="false">
      <ellipse className={styles.carShadow} cx="340" cy="277" rx="291" ry="42" />
      <path className={styles.groundLine} d="M42 277H638" />
      <g className={styles.car}>
        <path className={styles.carBody} d="M57 239V216Q60 199 84 196L169 178 228 127Q254 105 296 103H429Q475 104 506 130L558 176 608 193Q628 199 631 221L626 244 591 250H82Z" />
        <path className={styles.carGlass} d="M192 174 240 135Q259 118 297 117H426Q466 117 494 141L532 174Z" />
        <path className={styles.carDetail} d="M326 117 321 175 318 238M436 117 449 175 456 236M75 215 135 210M209 207 528 196M218 237H477M344 191H366M468 189H488M530 191 545 178M594 231H624" />
        <g className={styles.wheels}>
          <circle cx="170" cy="241" r="36" />
          <circle cx="534" cy="241" r="36" />
          <circle cx="170" cy="241" r="20" />
          <circle cx="534" cy="241" r="20" />
          <path d="M170 225v32m-16-16h32m348-16v32m-16-16h32" />
        </g>
        <path className={styles.carOutline} pathLength="1" d="M57 239V216Q60 199 84 196L169 178 228 127Q254 105 296 103H429Q475 104 506 130L558 176 608 193Q628 199 631 221L626 244 591 250H574M494 250H210M130 250H82Z" />
        <path className={styles.headlights} d="M577 200 608 207 616 215M62 217 88 211" />
      </g>
    </svg>
  );
}
