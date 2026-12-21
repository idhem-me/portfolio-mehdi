"use client";
import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import s from "./pack.module.css";
import palette from "../../../pokemon/motion-background.module.css";
import type { Effect } from "../../../pokemon/opening-effect";
import fx from "./reveal.module.css";
import type { CSSProperties } from "react";

// Temporary reveal only. Do not write to the user's theme preference.
function themeWave(origin: HTMLElement) {
  const root = document.documentElement;
  const dark = root.classList.contains("dark");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if (reduced.matches) return;
  let stopped = false;
  let transition: ViewTransition | undefined;
  function setMode(value: boolean) {
    root.classList.toggle("dark", value);
    root.classList.toggle("light", !value);
  }
  async function wave(value: boolean) {
    if (stopped) return;
    const box = origin.getBoundingClientRect();
    const x = box.left + box.width / 2,
      y = box.top + box.height / 2;
    const radius = Math.hypot(
      Math.max(x, innerWidth - x),
      Math.max(y, innerHeight - y),
    );
    if (!document.startViewTransition) {
      setMode(value);
      await new Promise((resolve) => setTimeout(resolve, 560));
      return;
    }
    transition = document.startViewTransition(() => {
      if (!stopped) setMode(value);
    });
    await transition.ready;
    if (stopped) return;
    await root.animate(
      {
        clipPath: [0, radius].map(
          (r) => "circle(" + r + "px at " + x + "px " + y + "px)",
        ),
      },
      {
        duration: 610,
        easing: "ease-in-out",
        pseudoElement: "::view-transition-new(root)",
      },
    ).finished;
    await transition.finished;
  }
  const stop = () => {
    if (stopped) return;
    stopped = true;
    transition?.skipTransition();
    setMode(dark);
    root.removeAttribute("data-shiny-wave");
  };
  root.setAttribute("data-shiny-wave", "");
  void wave(!dark)
    .then(() => wave(dark))
    .then(stop, stop);
  return stop;
}
type Accent = {
  effect?: Effect;
  shiny: boolean;
  slot?: number;
};

export function CardLight({ effect, shiny, slot }: Accent) {
  if (!effect && !shiny) return null;
  const batch = slot !== undefined;
  const count = batch ? 4 : shiny ? 12 : 8;
  return (
    <span
      aria-hidden
      className={fx.light + " " + palette.palette}
      data-palette={effect ?? "aurora"}
      data-card-light={effect ?? "shiny"}
      data-stars={shiny || undefined}
      data-slot={slot}
      style={
        {
          "--wait": batch ? (slot === 0 ? 0 : 780 + 55 * slot) + "ms" : "0ms",
        } as CSSProperties
      }
    >
      <span className={fx.surface} />
      {Array.from({ length: count }, (_, i) => {
        // Scatter on a rounded square, leaving the central artwork clear.
        const theta =
          ((i + 0.26 + 0.18 * Math.sin(i * 17 + (slot ?? 0))) * 2 * Math.PI) /
          count;
        const x = Math.cos(theta),
          y = Math.sin(theta);
        const radius = (i % 2 ? 42 : 48) / Math.max(Math.abs(x), Math.abs(y));
        return (
          <i
            key={i}
            style={
              {
                left: 50 + radius * x + "%",
                top: 50 + radius * y + "%",
                "--dx": x * (2 + (i % 4)) + "cqw",
                "--dy": y * (3 + (i % 3)) + "cqw",
                "--lag": ((i * 83) % 260) + "ms",
              } as CSSProperties
            }
          />
        );
      })}
    </span>
  );
}

export function Reveal({
  kind,
  shiny,
  fresh = true,
  effect,
  slot,
  wave = true,
}: Accent & {
  wave?: boolean;
  kind: string;
  fresh?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const t = useTranslations("pokemonDemo");
  useEffect(() => {
    if (wave && shiny && ref.current)
      return themeWave(ref.current.parentElement!);
  }, [shiny, wave]);
  return (
    <>
      <CardLight effect={effect} shiny={shiny} slot={slot} />
      <span
        ref={ref}
        hidden={!fresh}
        className={s.newBadge}
        data-effect={shiny ? "shiny" : kind}
      >
        {wave && shiny && (
          <style>{`html[data-shiny-wave]::view-transition{pointer-events:none}html[data-shiny-wave]::view-transition-old(root),html[data-shiny-wave]::view-transition-new(root){animation:none;mix-blend-mode:normal}`}</style>
        )}
        {t("new")}
      </span>
    </>
  );
}
