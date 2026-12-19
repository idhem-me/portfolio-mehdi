"use client";
import { generationLimit } from "./rotation";
import { useLayoutEffect, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { Button } from "@/components/ui/button";
import { Layers, PackageOpen, ArrowLeftRight, Store } from "lucide-react";
import {
  Pack,
  series as allSeries,
  type Series,
} from "../(site)/playground/pokemon-collection/pack";
import s from "./game.module.css";

const series = allSeries.slice(0, generationLimit);
const spring = (stiffness: number, damping: number) => ({
  type: "spring" as const,
  stiffness,
  damping,
});
const icons = [PackageOpen, Layers, ArrowLeftRight, Store];

export function Navigation({
  alerts = 0,
  active,
  change,
}: {
  active: number;
  alerts?: number;
  change: (i: number) => void;
}) {
  const t = useTranslations("pokemonDemo");
  const labels = [t("opening"), t("collection"), t("trade"), t("store")];
  const reduce = useReducedMotion();
  return (
    <nav className={s.nav} aria-label={t("collection")}>
      {icons.map((Icon, i) => {
        const selected = active === i;
        return (
          <button
            key={i}
            aria-label={labels[i]}
            aria-current={selected ? "page" : undefined}
            onClick={() => change(i)}
          >
            {selected && (
              <motion.span
                layoutId="pokemon-active"
                className={s.pill}
                transition={reduce ? { duration: 0 } : spring(340, 28)}
              />
            )}
            {i === 2 && alerts > 0 && (
              <span className="absolute -end-1 -top-1 z-10 rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground">
                {alerts}
              </span>
            )}
            <motion.span
              key={String(selected)}
              initial={{ scale: selected && !reduce ? 0.72 : 1 }}
              animate={{ scale: 1 }}
              transition={spring(520, 14)}
            >
              <Icon size={22} aria-hidden />
            </motion.span>
            <motion.span
              className="overflow-hidden whitespace-nowrap text-sm font-medium"
              initial={false}
              animate={{ width: selected ? "auto" : 0 }}
              transition={reduce ? { duration: 0 } : spring(300, 26)}
            >
              <span className="ps-2">{labels[i]}</span>
            </motion.span>
          </button>
        );
      })}
    </nav>
  );
}

export function Carousel({
  choose,
  remaining,
  progress,
  index,
  setIndex,
}: {
  choose: (item: Series, quantity: 1 | 10) => void;
  remaining: number;
  index: number;
  setIndex: (index: number) => void;
  progress: { owned: number; total: number }[];
}) {
  const t = useTranslations("pokemonDemo");

  const [forward, setForward] = useState(true);
  const reduced = useReducedMotion();
  const start = useRef<number | null>(null);
  const moved = useRef(false);
  const pagination = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const row = pagination.current!;
    row.scrollTo({
      left: (index + 0.5) * 44 - row.clientWidth / 2,
      behavior: reduced ? "instant" : "smooth",
    });
  }, [index, reduced]);
  function go(next: number) {
    const target = (next + series.length) % series.length;
    setForward(target > index);
    setIndex(target);
  }
  return (
    <div
      className={s.carousel}
      dir="ltr"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          const next =
            (index + (e.key === "ArrowRight" ? 1 : -1) + series.length) %
            series.length;
          go(next);
          const selector = (e.target as HTMLElement).hasAttribute(
            "data-collection",
          )
            ? "[data-collection]"
            : "button[aria-pressed]";
          e.currentTarget
            .querySelectorAll<HTMLButtonElement>(selector)
            [next]?.focus({ preventScroll: true });
        }
      }}
    >
      <motion.div
        className={s.track}
        onPointerDown={(e) => {
          if (e.isPrimary) {
            start.current = e.clientX;
            moved.current = false;
          }
        }}
        onPointerMove={(e) => {
          if (start.current !== null && Math.abs(e.clientX - start.current) > 8)
            moved.current = true;
        }}
        onPointerCancel={() => {
          start.current = null;
        }}
        onPointerUp={(e) => {
          if (start.current === null) return;
          const delta = e.clientX - start.current;
          start.current = null;
          if (Math.abs(delta) > 35) {
            moved.current = true;
            go(index - Math.sign(delta));
          }
        }}
      >
        {series.map((item, i) => {
          const offset = i - index;
          return (
            <motion.div
              key={item.id}
              className={s.slide}
              initial={false}
              style={{ zIndex: series.length - Math.abs(offset) }}
              animate={{ x: offset * 89 + "%" }}
              transition={reduced ? { duration: 0 } : spring(170, 22)}
            >
              <motion.button
                type="button"
                className={s.cover}
                data-collection={item.id}
                tabIndex={i === index ? 0 : -1}
                aria-label={
                  item.id +
                  " " +
                  t("regions." + item.name) +
                  " · " +
                  t("packSize")
                }
                aria-current={i === index}
                disabled={!remaining}
                onPointerDown={(e) =>
                  e.currentTarget.setPointerCapture(e.pointerId)
                }
                onClick={(e) => {
                  if (e.detail && moved.current) return;
                  if (i === index) choose(item, 1);
                  else go(i);
                }}
                animate={{
                  scale: i === index ? 1 : 0.8,
                  rotate: offset * 7,
                }}
                transition={reduced ? { duration: 0 } : spring(170, 22)}
                whileHover={
                  reduced ? undefined : { scale: i === index ? 1.035 : 0.86 }
                }
                whileTap={reduced ? undefined : { scale: 0.96 }}
              >
                <Pack collection={item} />
              </motion.button>
            </motion.div>
          );
        })}
      </motion.div>
      <p className="text-center text-sm font-medium text-muted-foreground">
        {t("generation")} {series[index].generation} ·{" "}
        {t("regions." + series[index].name)}
        <span
          data-progress
          className="mt-1 block font-semibold tabular-nums text-foreground"
          aria-live="polite"
        >
          {progress[index].owned}/{progress[index].total}
        </span>
      </p>
      <div className={s.pagination} ref={pagination}>
        <div className={s.dots}>
          {series.map((item, i) => (
            <button
              type="button"
              key={item.id}
              aria-label={t("regions." + item.name)}
              aria-pressed={i === index}
              onClick={() => go(i)}
            >
              <span />
            </button>
          ))}
          <motion.span
            className={s.indicator}
            initial={false}
            animate={{
              left: index * 44 + 12,
              right: (series.length - index - 1) * 44 + 12,
            }}
            transition={
              reduced
                ? { duration: 0 }
                : {
                    left: forward ? spring(140, 18) : spring(520, 34),
                    right: forward ? spring(520, 34) : spring(140, 18),
                  }
            }
          />
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-2 pt-1">
        <Button
          className="min-h-11"
          disabled={!remaining}
          onClick={() => choose(series[index], 1)}
        >
          {t("onePack")}
        </Button>
        <Button
          data-ten
          className="min-h-11"
          variant="secondary"
          disabled={remaining < 10}
          onClick={() => choose(series[index], 10)}
        >
          {t("tenPacks")}
        </Button>
      </div>
    </div>
  );
}

const holdMs = 600;

export function Hold({ open, batch }: { open: () => void; batch: boolean }) {
  const t = useTranslations("pokemonDemo");
  const reduce = useReducedMotion();
  const progress = useMotionValue(0);
  const shake = useMotionValue(0);
  const fill = useTransform(
    progress,
    (v) => "inset(0 " + Math.max(0, 100 - v * 100) + "% 0 0)",
  );
  const [holding, setHolding] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      progress.stop();
      shake.stop();
    },
    [progress, shake],
  );
  function start() {
    if (timer.current !== undefined) return;
    setHolding(true);
    progress.set(0);
    animate(progress, 1, { duration: holdMs / 1000, ease: "linear" });
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      setHolding(false);
      open();
    }, holdMs);
  }
  function stop() {
    if (timer.current === undefined) return;
    clearTimeout(timer.current);
    timer.current = undefined;
    if (!reduce)
      animate(shake, 0, {
        ...spring(700, 9),
        velocity: 260 * Math.min(1, progress.get() * 2 + 0.3),
      });
    animate(progress, 0, reduce ? { duration: 0 } : spring(260, 14));
    setHolding(false);
  }
  return (
    <motion.button
      type="button"
      data-hold
      style={{ x: shake }}
      className={s.hold}
      aria-label={t(batch ? "holdTen" : "hold")}
      initial={false}
      animate={{ scale: holding ? 0.96 : 1 }}
      transition={reduce ? { duration: 0 } : spring(520, 20)}
      onPointerDown={(e) => {
        if (e.button === 0 && e.isPrimary) {
          e.currentTarget.setPointerCapture(e.pointerId);
          start();
        }
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onBlur={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          if (!e.repeat) start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") stop();
      }}
    >
      <span>{t(batch ? "holdTen" : "hold")}</span>
      <motion.span aria-hidden style={{ clipPath: fill }}>
        {t(batch ? "holdTen" : "hold")}
      </motion.span>
    </motion.button>
  );
}
