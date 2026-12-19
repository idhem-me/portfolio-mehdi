"use client";
import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import s from "./pack.module.css";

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
export function Reveal({
  kind,
  shiny,
  fresh = true,
}: {
  kind: string;
  shiny: boolean;
  fresh?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const t = useTranslations("pokemonDemo");
  useEffect(() => {
    if (shiny && ref.current) return themeWave(ref.current.parentElement!);
  }, [shiny]);
  return (
    <span
      ref={ref}
      hidden={!fresh}
      className={s.newBadge}
      data-effect={shiny ? "shiny" : kind}
    >
      {shiny && (
        <style>{`html[data-shiny-wave]::view-transition-old(root),html[data-shiny-wave]::view-transition-new(root){animation:none;mix-blend-mode:normal}`}</style>
      )}
      {t("new")}
    </span>
  );
}
