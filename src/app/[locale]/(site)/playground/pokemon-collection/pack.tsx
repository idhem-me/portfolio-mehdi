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
const cutThreshold = 0.3;
const flat = Array<number>(81).fill(16);
type Stroke = {
  baseline: number;
  heights: number[];
  lastX: number;
  lastY: number;
  id: number;
  x: number;
  y: number;
  width: number;
  left: number;
  side: number;
  path: string;
  progress: number;
};

// Interpolate sparse pointer events on a shared grid in packet coordinates.
function sample(current: Stroke, x: number, y: number) {
  const u = Math.min(1, Math.max(0, (x - current.left) / current.width));
  const v = Math.max(
    10,
    Math.min(22, 16 + (100 * (y - current.baseline)) / current.width),
  );
  const heights = current.heights.slice();
  const end = Math.round(u * (flat.length - 1));
  const start = current.lastX;
  for (let j = Math.min(start, end); j <= Math.max(start, end); j++) {
    const t = end === start ? 1 : (j - start) / (end - start);
    heights[j] = current.lastY + (v - current.lastY) * t;
  }
  return { ...current, heights, lastX: end, lastY: v };
}

export function Pack({
  collection,
  bounds,
  opening = false,
  tapSeal = false,
  batch = false,
  released = 0,
  tear,
}: {
  collection: Series;
  bounds?: DOMRect;
  opening?: boolean;
  tapSeal?: boolean;
  batch?: boolean;
  released?: number;
  tear?: () => void;
}) {
  const t = useTranslations("pokemonDemo");
  const drag = useRef<Stroke | null>(null);
  const [stroke, draw] = useState<Stroke | null>(null);
  const [cut, finishCut] = useState<Stroke | null>(null);
  const completing = useRef<number | null>(null);
  useLayoutEffect(
    () => () => {
      if (completing.current !== null) cancelAnimationFrame(completing.current);
    },
    [],
  );
  function reset() {
    if (!drag.current) return;
    drag.current = null;
    draw(null);
  }
  const paper = !!tear || batch;
  const profile = stroke ?? cut;
  const progress = profile?.progress ?? 0;
  const side = profile?.side ?? 1;
  const detached = opening || released > 0;
  const cursor = (profile?.lastX ?? 0) / (flat.length - 1);
  const extent = detached
    ? 1
    : profile
      ? (side === 1 ? cursor : 1 - cursor) * Math.min(1, progress * 5)
      : 0;
  const points = paper
    ? (profile?.heights ?? flat).map((y, i) => {
        const x = i / (flat.length - 1);
        const torn = detached || (stroke && (side === 1 ? x : 1 - x) <= extent);
        const grain =
          0.18 * Math.sin(i * 2.45 + released) + 0.1 * Math.sin(i * 1.37);
        const wave = profile ? 0 : 0.55 * Math.sin(i * 0.12 + released);
        return [100 * x, y + (torn ? grain + wave : 0)];
      })
    : [];
  const edge = points.map(([x, y]) => x + "% " + y.toFixed(3) + "%").join(",");
  const rim = points.map(([x, y]) => x + "," + y.toFixed(3)).join(" ");
  const hidden = (1 - extent) * 100 + "%";
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  // Measure displacement from the actual touch, independent of the nearer edge.
  function move(id: number, x: number, y: number) {
    const current = drag.current;
    if (!current || current.id !== id || !tear) return;
    const dx = x - current.x;
    const side = dx === 0 ? current.side : Math.sign(dx);
    const distance = Math.abs(dx) / current.width;
    const next = {
      ...sample(current, x, y),
      side,
      progress: Math.min(1, distance / cutThreshold),
      path: current.path + " L" + x + " " + y,
    };
    if (distance < cutThreshold) {
      drag.current = next;
      draw(next);
      return;
    }
    drag.current = null;
    const end = next.left + (side === 1 ? next.width : 0);
    const duration = reduced
      ? 0
      : Math.min(45, (90 * Math.abs(end - x)) / next.width);
    const start = performance.now();
    const open = tear;
    function complete(now: number) {
      const fraction = duration
        ? Math.min(1, Math.max(0, (now - start) / duration))
        : 1;
      const tip = x + (end - x) * fraction * (0.5 + 0.5 * fraction);
      const frame = sample(next, tip, y);
      if (fraction < 1) {
        draw({ ...frame, path: next.path + " L" + tip + " " + y });
        completing.current = requestAnimationFrame(complete);
        return;
      }
      completing.current = null;
      finishCut(frame);
      draw(null);
      open();
    }
    complete(start);
  }
  // The free end rolls inward, while the uncut portion stays attached.
  const fold = points.map(([x, y]) => {
    const distance = (side === 1 ? x : 100 - x) / 100;
    const bend = reduced ? 0 : Math.max(0, extent - distance) ** 2;
    return {
      top: x + "% " + (bend * 7).toFixed(3) + "%",
      bottom: x + "% " + (y - bend * 1.6).toFixed(3) + "%",
    };
  });
  const seam = [
    ...fold.map((p) => p.top),
    ...fold.map((p) => p.bottom).reverse(),
  ].join(",");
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
      { duration: 340, easing: "cubic-bezier(.18,.55,.24,1)" },
    );
    return () => animation.cancel();
  }, [bounds, reduced]);
  return (
    <div
      ref={ref}
      className={s.wrapperStage}
      aria-hidden
      data-open={opening || (tear ? false : undefined)}
      data-paper={paper || undefined}
      data-series={collection.id}
    >
      <motion.div
        style={
          paper
            ? { clipPath: "polygon(" + edge + ",100% 100%,0 100%)" }
            : undefined
        }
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
        {paper && extent > 0 && (
          <svg
            className={s.rim}
            viewBox="0 0 100 100"
            fill="none"
            strokeLinejoin="round"
            style={{
              clipPath:
                side === 1
                  ? "inset(0 " + hidden + " 0 0)"
                  : "inset(0 0 0 " + hidden + ")",
            }}
          >
            <polyline
              points={rim}
              stroke="#170d34"
              strokeOpacity=".38"
              strokeWidth="2.1"
            />
            <polyline points={rim} stroke="#cfdef7" strokeWidth="1.15" />
            <polyline points={rim} stroke="white" strokeWidth=".48" />
          </svg>
        )}
      </motion.div>
      <motion.div
        data-seam
        style={
          paper
            ? {
                clipPath: "polygon(" + seam + ")",
                transformOrigin: side === 1 ? "right 16%" : "left 16%",
              }
            : undefined
        }
        className={s.seam}
        initial={opening ? { x: "0vw", y: "0dvh", rotate: 0 } : false}
        animate={
          opening
            ? { x: "110vw", y: "-12dvh", rotate: 14, scaleY: 0.54 }
            : {
                x: "0vw",
                y: "0dvh",
                rotate: reduced ? 0 : side * progress * 0.6,
                scaleY: 1,
              }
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
          data-hint={(!stroke && !cut && !detached) || undefined}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => {
            if (
              opening ||
              !e.isPrimary ||
              e.button !== 0 ||
              drag.current ||
              completing.current !== null
            )
              return;
            const r = e.currentTarget.getBoundingClientRect();
            const side = e.clientX < r.left + r.width / 2 ? 1 : -1;

            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = sample(
              {
                baseline: r.top + r.height / 2,
                heights: flat,
                lastX: Math.round(
                  ((e.clientX - r.left) / r.width) * (flat.length - 1),
                ),
                lastY: 16,
                id: e.pointerId,
                x: e.clientX,
                y: e.clientY,
                width: r.width,
                left: r.left,
                side,
                progress: 0,
                path: "M" + e.clientX + " " + e.clientY,
              },
              e.clientX,
              e.clientY,
            );
            draw(drag.current);
          }}
          onPointerMove={(e) => move(e.pointerId, e.clientX, e.clientY)}
          onPointerUp={(e) => {
            const current = drag.current;
            if (!current || current.id !== e.pointerId) return;
            move(e.pointerId, e.clientX, e.clientY);
            if (!drag.current) return;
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
                  strokeWidth="3"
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
