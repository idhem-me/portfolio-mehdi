"use client";
import { createPortal } from "react-dom";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { useLayoutEffect, useRef, useState } from "react";
import s from "./pack.module.css";

export const series = [
  {
    id: "01",
    name: "Kanto",
    generation: "I",
    sprite: "/pokemon/sprites/151.png",
  },
  {
    id: "02",
    name: "Johto",
    generation: "II",
    sprite: "/pokemon/sprites/251.png",
  },
  {
    id: "03",
    name: "Hoenn",
    generation: "III",
    sprite: "/pokemon/sprites/385.png",
  },
  {
    id: "04",
    name: "Sinnoh",
    generation: "IV",
    sprite: "/pokemon/sprites/491.png",
  },
  {
    id: "05",
    name: "Unova",
    generation: "V",
    sprite: "/pokemon/sprites/494.png",
  },
  {
    id: "06",
    name: "Kalos",
    generation: "VI",
    sprite: "/pokemon/sprites/719.png",
  },
  {
    id: "07",
    name: "Alola",
    generation: "VII",
    sprite: "/pokemon/sprites/802.png",
  },
  {
    id: "08",
    name: "Galar",
    generation: "VIII",
    sprite: "/pokemon/sprites/893.png",
  },
  {
    id: "09",
    name: "Paldea",
    generation: "IX",
    sprite: "/pokemon/sprites/1025.png",
  },
];
export type Series = (typeof series)[number];

const seamDurationMs = 360;
type Stroke = {
  id: number;
  x: number;
  y: number;
  width: number;
  edge: number;
  side: number;
  path: string;
  progress: number;
};

function curl(amount: number, side: number) {
  const points = Array.from({ length: 17 }, (_, i) => {
    const x = i / 16;
    const bend = Math.max(
      0,
      1 - (side === 1 ? x : 1 - x) / (0.12 + 0.65 * amount),
    );
    return x * 100 + "% " + amount * 85 * bend * bend + "%";
  });
  return "polygon(" + points.join(",") + ",100% 100%,0 100%)";
}

export function Pack({
  collection,
  bounds,
  opening = false,
  tapSeal = false,
  tear,
}: {
  collection: Series;
  bounds?: DOMRect;
  opening?: boolean;
  tapSeal?: boolean;
  tear?: () => void;
}) {
  const t = useTranslations("pokemonDemo");
  const drag = useRef<Stroke | null>(null);
  const [stroke, draw] = useState<Stroke | null>(null);
  function reset() {
    drag.current = null;
    draw(null);
  }
  const progress = stroke?.progress ?? 0;
  const side = stroke?.side ?? 1;
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    if (!bounds || reduced) return;
    const node = ref.current!;
    const to = node.getBoundingClientRect();
    const x = bounds.x - to.x + (bounds.width - to.width) / 2;
    const y = bounds.y - to.y + (bounds.height - to.height) / 2;
    const animation = node.animate(
      [
        {
          transform: `translate(${x}px,${y}px) scale(${bounds.width / to.width})`,
        },
        { transform: "translate(0,0) scale(1)" },
      ],
      { duration: 500, easing: "cubic-bezier(.18,.85,.25,1.08)" },
    );
    return () => animation.cancel();
  }, [bounds, reduced]);
  return (
    <div
      ref={ref}
      className={s.wrapperStage}
      aria-hidden
      data-open={opening || (tear ? false : undefined)}
      data-series={collection.id}
    >
      <motion.div
        data-wrapper
        className={s.wrapper}
        initial={opening ? { y: "0dvh", rotate: 0 } : false}
        animate={
          opening ? { y: "100dvh", rotate: 8 } : { y: "0dvh", rotate: 0 }
        }
        transition={{ delay: 0.36, duration: 0.54, ease: [0.55, 0, 0.8, 0.55] }}
      >
        <div className={s.print}>
          <Image
            src={collection.sprite}
            width={96}
            height={96}
            alt=""
            draggable={false}
            unoptimized
            loading="eager"
          />
          <strong>{t("regions." + collection.name)}</strong>
          <span>{t("packSize")}</span>
        </div>
      </motion.div>
      <motion.div
        data-seam
        style={
          tear
            ? {
                clipPath: curl(opening ? 1 : progress, side),
                transformOrigin: side === 1 ? "right bottom" : "left bottom",
                transition: stroke ? "none" : "clip-path 180ms ease-out",
              }
            : undefined
        }
        className={s.seam}
        initial={opening ? { x: "0vw", y: "0dvh", rotate: 0 } : false}
        animate={
          opening
            ? { x: "110vw", y: "-12dvh", rotate: 14, scaleY: 0.54 }
            : { x: "0vw", y: "0dvh", rotate: -side * progress * 3, scaleY: 1 }
        }
        transition={{
          duration: opening ? seamDurationMs / 1000 : 0.13,
          ease: "easeOut",
        }}
      >
        <span dir="ltr">{collection.id}</span>
      </motion.div>
      {tear ? (
        <div
          data-cut-guide
          className={s.cut}
          data-seal
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => {
            if (opening || !e.isPrimary || e.button !== 0 || drag.current)
              return;
            const r = e.currentTarget.getBoundingClientRect();
            const side = e.clientX < r.left + r.width / 2 ? 1 : -1;
            const edge = side === 1 ? r.left : r.right;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = {
              id: e.pointerId,
              x: e.clientX,
              y: e.clientY,
              width: r.width,
              edge,
              side,
              progress: 0,
              path:
                "M" +
                edge +
                " " +
                (r.top + r.height / 2) +
                " L" +
                e.clientX +
                " " +
                e.clientY,
            };
            draw(drag.current);
          }}
          onPointerMove={(e) => {
            const current = drag.current;
            if (!current || current.id !== e.pointerId) return;
            const fraction =
              ((e.clientX - current.edge) * current.side) / current.width;
            const distance =
              ((e.clientX - current.x) * current.side) / current.width;
            if (fraction >= 0.96 && distance >= 0.42) {
              reset();
              tear();
              return;
            }
            const next = {
              ...current,
              progress: Math.max(0, Math.min(1, distance * 1.25)),
              path: current.path + " L" + e.clientX + " " + e.clientY,
            };
            drag.current = next;
            draw(next);
          }}
          onPointerUp={(e) => {
            const current = drag.current;
            if (!current || current.id !== e.pointerId) return;
            reset();
            if (
              tapSeal &&
              Math.hypot(e.clientX - current.x, e.clientY - current.y) < 6
            )
              tear();
          }}
          onLostPointerCapture={reset}
          onPointerCancel={reset}
        >
          {stroke &&
            createPortal(
              <svg aria-hidden className={s.trace} data-cut-trace>
                <path
                  d={stroke.path}
                  fill="none"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>,
              document.body,
            )}
        </div>
      ) : (
        <div data-cut-guide className={s.cut} />
      )}
    </div>
  );
}
