"use client";
import { useRef, useLayoutEffect } from "react";
import { useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import CircularCarousel from "../../../../../../vendor/react-bits/CircularCarousel";
import { Pack, type Series } from "./pack";
import s from "./pack.module.css";

export function PackPicker({
  origin,
  collection,
  pick,
}: {
  origin?: DOMRect;
  collection: Series;
  pick: (bounds: DOMRect) => void;
}) {
  const t = useTranslations("pokemonDemo");
  const picker = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    const root = picker.current;
    if (!origin || reduced || !root) return;
    root.style.visibility = "hidden";
    const frame = requestAnimationFrame(() => {
      root.style.visibility = "";
      const active = root.querySelector<HTMLButtonElement>(
        'button[aria-current="true"]',
      );
      if (!active) return;
      const end = active.firstElementChild!.getBoundingClientRect();
      if (!end.width) return;
      const x = origin.left + origin.width / 2 - end.left - end.width / 2;
      const y = origin.top + origin.height / 2 - end.top - end.height / 2;
      const scale = origin.width / end.width;
      root.animate(
        [
          {
            transformOrigin: `${end.left + end.width / 2 - root.getBoundingClientRect().left}px ${end.top + end.height / 2 - root.getBoundingClientRect().top}px`,
            transform: `translate(${x}px,${y}px) scale(${scale})`,
          },
          { transform: "scale(1.035)", offset: 0.75 },
          { transform: "none" },
        ],
        { duration: 460, easing: "cubic-bezier(.2,.8,.25,1)" },
      );
      for (const button of root.querySelectorAll("button")) {
        if (button !== active)
          button.animate([{ opacity: 0 }, { opacity: 1 }], {
            delay: 75,
            duration: 280,
            fill: "backwards",
          });
      }
    });
    return () => {
      root.style.visibility = "";
      cancelAnimationFrame(frame);
    };
  }, [origin, reduced]);
  function select(bounds: DOMRect) {
    const root = picker.current;
    if (!root || root.inert) return;
    const active = root.querySelector<HTMLButtonElement>(
      'button[aria-current="true"]',
    );
    if (reduced || !active) return pick(bounds);
    root.inert = true;
    for (const button of root.querySelectorAll("button")) {
      if (button !== active)
        button.animate(
          [{ opacity: getComputedStyle(button).opacity }, { opacity: 0 }],
          { duration: 135, fill: "forwards" },
        );
    }
    const zoom = active.animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.11)" }],
      { duration: 150, easing: "cubic-bezier(.44,0,.8,.58)", fill: "forwards" },
    );
    zoom.onfinish = () => {
      if (active.isConnected)
        pick(active.firstElementChild!.getBoundingClientRect());
    };
  }
  const packs = Array.from({ length: 10 }, (_, i) => ({
    title:
      t("regions." + collection.name) +
      " · " +
      t("packNumber", { number: i + 1 }),
    face: <Pack collection={collection} />,
  }));
  return (
    <div className="space-y-4 text-center">
      <h1 className="text-xl font-semibold">{t("choose")}</h1>
      <div ref={picker} className={s.picker} data-picker>
        <CircularCarousel
          label={t("choose")}
          items={packs}
          cardWidth={300}
          gap={26}
          curve={0}
          tilt={-7}
          parallax={0.06}
          intro="none"
          autoplay="off"
          onItemClick={select}
        />
      </div>
    </div>
  );
}
