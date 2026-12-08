"use client";

import { useEffect, useRef } from "react";
import causticTexture from "./aquatic-caustics.webp";
import styles from "./aquatic-background.module.css";

const currents = [
  "M-160 650 C 80 820 232 760 440 626 S 790 475 995 578 S 1315 671 1600 439",
  "M-160 665 C 80 847 234 780 446 642 S 788 495 998 590 S 1320 680 1600 454",
  "M-160 690 C 82 870 245 797 460 662 S 790 514 1000 605 S 1325 701 1600 473",
  "M-160 736 C 82 896 270 843 490 700 S 797 556 1012 642 S 1330 741 1600 510",
  "M-160 762 C 87 922 280 866 520 725 S 801 585 1024 661 S 1340 776 1600 533",
  "M-160 802 C 85 964 303 896 545 749 S 812 622 1040 703 S 1343 808 1600 568",
];

const bubbles = [
  [90, 504, 2], [210, 289, 1], [350, 702, 1.5], [468, 404, 1],
  [605, 234, 1.25], [796, 716, 1.5], [1007, 325, 2], [1206, 551, 1],
  [1290, 391, 1.5], [1378, 673, 1],
];

export function AquaticBackground({ variant = "dashboard" }: { variant?: "login" | "dashboard" }) {
  const spotlight = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const light = spotlight.current;
    if (!light) return;

    const desktopMotion = matchMedia("(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)");
    let frame = 0;

    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse" || !desktopMotion.matches) return;

      cancelAnimationFrame(frame);
      const x = event.clientX;
      const y = event.clientY;
      frame = requestAnimationFrame(() => {
        light?.style.setProperty("--light-x", x + "px");
        light?.style.setProperty("--light-y", y + "px");
      });
    }

    function updateListener() {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(frame);
      if (desktopMotion.matches) window.addEventListener("pointermove", move, { passive: true });
    }

    updateListener();
    desktopMotion.addEventListener("change", updateListener);
    return () => {
      desktopMotion.removeEventListener("change", updateListener);
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className={styles.background} data-variant={variant} aria-hidden="true">
      <div className={styles.caustics} style={{ backgroundImage: `url(${causticTexture.src})` }} />
      <div className={styles.rays} />
      <div className={styles.spotlight} ref={spotlight} />
      <svg className={styles.currents} viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none">
        {currents.map((path) => (
          <path key={path} d={path} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      <svg className={styles.bubbles} viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none">
        {bubbles.map(([x, y, radius]) => <circle key={x} cx={x} cy={y} r={radius} />)}
      </svg>
    </div>
  );
}
