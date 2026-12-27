import { ReactNode, useEffect, useRef, useState } from "react";
import styles from "./ScaledArt.module.css";

/**
 * Draws a fixed-size design (e.g. a 1080x1350 social post) and scales it to fit the width of its container,
 * so the same artwork stays pixel-faithful from a phone thumbnail to a full-size lightbox.
 */
export function ScaledArt({
  width,
  height,
  label,
  className,
  children,
}: {
  width: number;
  height: number;
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setScale(el.clientWidth / width);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  return (
    <div
      ref={ref}
      role="img"
      aria-label={label}
      className={`${styles.frame} ${className ?? ""}`}
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      <div
        aria-hidden="true"
        className={styles.canvas}
        style={{ width, height, transform: `scale(${scale})`, visibility: scale ? "visible" : "hidden" }}
      >
        {children}
      </div>
    </div>
  );
}

export default ScaledArt;
