"use client";
import { useRef } from "react";
import { useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import CircularCarousel from "../../../../../../vendor/react-bits/CircularCarousel";
import { Pack, type Series } from "./pack";
import s from "./pack.module.css";

export function PackPicker({
  collection,
  pick,
}: {
  collection: Series;
  pick: (bounds: DOMRect) => void;
}) {
  const t = useTranslations("pokemonDemo");
  const picker = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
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
      <p className="text-sm">{t("choose")}</p>
    </div>
  );
}
