"use client";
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
  const packs = Array.from({ length: 10 }, (_, i) => ({
    title:
      t("regions." + collection.name) +
      " · " +
      t("packNumber", { number: i + 1 }),
    face: <Pack collection={collection} />,
  }));
  return (
    <div className="space-y-4 text-center">
      <div className={s.picker} data-picker>
        <CircularCarousel
          label={t("choose")}
          items={packs}
          cardWidth={330}
          gap={26}
          curve={0}
          tilt={-7}
          parallax={0.06}
          intro="none"
          autoplay="off"
          onItemClick={pick}
        />
      </div>
      <p className="text-sm">{t("choose")}</p>
    </div>
  );
}
