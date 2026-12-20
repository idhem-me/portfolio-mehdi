"use client";
import { useMemo, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, Sparkles, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PokemonEntry } from "@/features/pokemon/data";
import { rarity } from "../(site)/playground/pokemon-collection/prototype";
import { series } from "../(site)/playground/pokemon-collection/pack";
import { Choice } from "./choice";
import { describe, godChance, shinyDenominator } from "./album";
import { packOdds } from "./odds";
import { generationLimit } from "./rotation";

export function OddsPage({
  entries,
  back,
}: {
  entries: PokemonEntry[];
  back: () => void;
}) {
  const t = useTranslations("pokemonDemo"),
    p = useTranslations("pokemon");
  const locale = useLocale();
  const [query, search] = useState("");
  const [generation, setGeneration] = useState("");
  const [quality, setQuality] = useState("");
  const rows = useMemo(() => {
    const odds = packOdds(entries);
    return entries.map((entry) => ({
      entry,
      rank: describe(entry).rank,
      ...odds.get(entry.id)!,
    }));
  }, [entries]);
  const percent = new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 4,
  });
  const clean = (value: string) =>
    value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
  const key = clean(query);
  const filtered = rows.filter(
    ({ entry, rank }) =>
      (!generation || entry.generation === Number(generation)) &&
      (!quality || rank === Number(quality)) &&
      (clean(entry.name).includes(key) ||
        String(entry.dexId ?? entry.id)
          .padStart(4, "0")
          .includes(key.replace(/^#/, ""))),
  );
  return (
    <section id="odds" className="mx-auto max-w-xl space-y-4">
      <Button variant="ghost" className="min-h-11" onClick={back}>
        <ArrowLeft className="rtl:rotate-180" />
        {t("settings")}
      </Button>
      <h1 className="text-2xl font-semibold tracking-tight">
        {t("odds.title")}
      </h1>
      <div className="divide-y rounded-2xl border bg-card px-3 text-sm text-card-foreground">
        <div className="flex items-center gap-2 py-3">
          <Sparkles className="size-4 shrink-0" />
          {t("odds.shiny")}
          <bdi
            dir="ltr"
            className="ms-auto shrink-0 font-semibold tabular-nums"
          >
            1 / {shinyDenominator.toLocaleString(locale)}
          </bdi>
        </div>
        <div className="flex items-center gap-2 py-3">
          <Package className="size-4 shrink-0" />
          {t("odds.natural")}
          <bdi className="ms-auto font-semibold tabular-nums">
            {percent.format(godChance)}
          </bdi>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">{t("odds.description")}</p>
      <div className="grid grid-cols-2 gap-2">
        <Input
          type="search"
          className="col-span-full min-h-11"
          placeholder={p("search")}
          aria-label={p("search")}
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <Choice
          label={p("generation")}
          value={generation}
          options={[
            { value: "", label: p("generation") },
            ...series.slice(0, generationLimit).map((region, i) => ({
              label: t("regions." + region.name),
              value: String(i + 1),
            })),
          ]}
          onChange={setGeneration}
        />
        <Choice
          label={t("rarity")}
          value={quality}
          options={[
            { value: "", label: t("rarity") },
            ...rarity.map((key, i) => ({ label: t(key), value: String(i) })),
          ]}
          onChange={setQuality}
        />
      </div>
      <table className="w-full table-fixed text-start text-sm tabular-nums">
        <thead className="sticky top-0 z-10 bg-background text-xs text-muted-foreground">
          <tr>
            <th className="py-3 text-start">Pokémon · {filtered.length}</th>
            <th className="w-[25%] text-end">{t("odds.pack")}</th>
            <th className="w-[25%] text-end">God Pack</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {filtered.map(({ entry, rank, pack, god }, index) => (
            <tr key={entry.id}>
              <th scope="row" className="py-2 text-start font-medium">
                <div className="flex items-center gap-1">
                  <Image
                    width={48}
                    height={48}
                    loading={index < 6 ? "eager" : "lazy"}
                    unoptimized
                    src={"/pokemon/" + entry.sprite}
                    alt=""
                    className="size-9 shrink-0 [image-rendering:pixelated] sm:size-12"
                  />
                  <div className="min-w-0 wrap-anywhere">
                    <span className="block text-xs font-normal text-muted-foreground">
                      <bdi>
                        #{String(entry.dexId ?? entry.id).padStart(4, "0")}
                      </bdi>{" "}
                      · {t("regions." + series[entry.generation - 1].name)}
                    </span>
                    <span>{entry.name}</span>
                    <span className="block text-xs font-normal text-muted-foreground">
                      {t(rarity[rank])}
                    </span>
                  </div>
                </div>
              </th>
              <td className="text-end text-xs sm:text-sm">
                {percent.format(pack)}
              </td>
              <td className="text-end text-xs sm:text-sm">
                {god ? percent.format(god) : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!filtered.length && (
        <p className="text-center text-sm text-muted-foreground">
          {p("noResults")}
        </p>
      )}
    </section>
  );
}
