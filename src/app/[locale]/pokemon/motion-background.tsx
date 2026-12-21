"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import type { Effect } from "./opening-effect";
import s from "./motion-background.module.css";

const Backdrop = dynamic(() => import("../../../../vendor/react-bits"), {
  ssr: false,
});

export function MotionBackground({ effect }: { effect: Effect }) {
  const ref = useRef<HTMLDivElement>(null);
  const { resolvedTheme } = useTheme();
  const [colors, setColors] = useState<string[]>();
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    function update() {
      if (!ref.current) return;
      const style = getComputedStyle(ref.current);
      const palette = ["base", "mid", "peak", "glow", "edge"]
        .map((token) => style.getPropertyValue("--motion-" + token).trim())
        .filter(Boolean);
      setColors(media.matches ? undefined : palette);
    }
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [effect, resolvedTheme]);
  return (
    <div
      ref={ref}
      className={s.motion + " " + s.palette}
      data-palette={effect}
      data-motion-effect={effect}
    >
      {colors && (
        <Backdrop
          effect={effect}
          colors={colors}
          light={resolvedTheme !== "dark"}
        />
      )}
    </div>
  );
}
