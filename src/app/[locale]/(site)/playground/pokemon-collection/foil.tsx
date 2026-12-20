"use client";
import dynamic from "next/dynamic";
import { useReducedMotion } from "motion/react";
import s from "./prototype.module.css";

const HoloCard = dynamic(
  () => import("../../../../../../vendor/react-bits/HoloCard"),
  { ssr: false },
);

export function Foil({
  preset,
}: {
  preset: "gold" | "cosmos" | "shards" | "rainbow";
}) {
  const reduced = useReducedMotion();
  if (reduced) return null;
  return (
    <HoloCard
      preset={preset}
      className={s.holo}
      frame={0}
      radius={0}
      shadow={false}
      tiltMax={15}
      glare={0.35}
      hoverScale={1.04}
      intensity={1}
    />
  );
}
