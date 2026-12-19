import { useEffect, useRef } from "react";
import s from "./prototype.module.css";

export function Foil({ material }: { material: "prism" | "vortex" }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    let release: (() => void) | undefined;
    let active = true;
    import("./foil-engine")
      .then((engine) => {
        if (active) release = engine.mount(canvas, material);
      })
      .catch(() => {
        if (active) canvas.dataset.rendered = "unavailable";
      });
    return () => {
      active = false;
      release?.();
    };
  }, [material]);
  return (
    <canvas
      aria-hidden
      data-finish={material}
      className={s.foil}
      width={512}
      height={512}
      ref={ref}
    />
  );
}
