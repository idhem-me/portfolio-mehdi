"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { PokemonEntry } from "@/features/pokemon/data";
import s from "./launch.module.css";

const lines = 24;
const featured = [
  143, 129, 25, 54, 132, 145, 52, 63, 39, 94, 7, 4, 1, 133, 151, 202,
];
const storage = "pokemon-last-intro";
function drawIntro(entries: PokemonEntry[]) {
  let previous = "-1/-1";
  try {
    previous = sessionStorage.getItem(storage) ?? previous;
  } catch {
    /* Private browsing */
  }
  const [lastLine, lastId] = previous.split("/").map(Number);
  const options = Array.from(
    { length: lines + featured.length },
    (_, i) => i,
  ).filter((i) => i !== lastLine && featured[i - lines] !== lastId);
  const index = options[Math.floor(Math.random() * options.length)];
  const pool = entries.filter((e) => !e.dexId && e.id !== lastId);
  const pokemon =
    entries.find((e) => e.id === featured[index - lines]) ??
    pool[Math.floor(Math.random() * pool.length)];
  try {
    sessionStorage.setItem(storage, index + "/" + pokemon.id);
  } catch {
    /* No persistence */
  }
  return { index, pokemon };
}

export function Launch({
  entries,
  ready,
  done,
}: {
  entries: PokemonEntry[];
  ready: boolean;
  done: (value: boolean) => void;
}) {
  const t = useTranslations("pokemonDemo.launch");
  const [intro, setIntro] = useState<ReturnType<typeof drawIntro>>();
  const [read, setRead] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setIntro(drawIntro(entries)));
    return () => cancelAnimationFrame(frame);
  }, [entries]);
  useEffect(() => {
    if (!intro) return;
    const timer = setTimeout(() => setRead(true), 2000);
    return () => clearTimeout(timer);
  }, [intro]);
  const complete = ready && read;
  useEffect(() => {
    if (!complete) return;
    const timer = setTimeout(() => done(true), 200);
    return () => clearTimeout(timer);
  }, [complete, done]);
  return (
    <main
      className={s.launch}
      data-launch
      data-complete={complete}
      aria-busy={!complete}
    >
      {intro && (
        <div className="flex w-full max-w-xs flex-col items-center gap-4 text-center">
          <Image
            unoptimized
            fetchPriority="high"
            loading="eager"
            width={144}
            height={144}
            src={"/pokemon/" + intro.pokemon.sprite}
            alt={intro.pokemon.name}
            className="size-36 [image-rendering:pixelated]"
          />
          <div
            role="progressbar"
            aria-label={t("loading")}
            className="h-2 w-52 overflow-hidden rounded-full bg-muted"
          >
            <div className={s.fill} />
          </div>
          <p role="status" className="min-h-12 text-balance font-medium">
            {t("line" + intro.index)}
          </p>
        </div>
      )}
    </main>
  );
}
