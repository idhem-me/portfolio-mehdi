"use client";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { FastForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Face,
  rarity,
  type Card,
} from "../(site)/playground/pokemon-collection/prototype";
import {
  Pack,
  type Series,
} from "../(site)/playground/pokemon-collection/pack";
import { Reveal } from "../(site)/playground/pokemon-collection/reveal";
import pack from "../(site)/playground/pokemon-collection/pack.module.css";
import s from "./game.module.css";

const total = 10;

// Sample once per opening so React updates never change a packet in flight.
function paperMotion(i: number) {
  const sway = Math.random() * 2 - 1;
  const direction = Math.random() < 0.5 ? -1 : 1;
  return {
    "--tilt": sway * 3 + "deg",
    "--drift": sway * 2.6 + "%",
    "--settle": 8 + Math.random() * 1.5 + "%",
    "--twist": direction * (5 + Math.random() * 9) + "deg",
    "--lift": -(80 + Math.random() * 35) + "%",
    "--flutter": Math.random() * 6 - 3 + "deg",
    "--leave": 2370 + i * 9 + "ms",
    "--drop-delay":
      (i === 0 ? 0 : 420 + (i - 1) * 201 + Math.random() * 38 - 19) + "ms",
  };
}

function Row({ cards, live = false }: { cards: Card[]; live?: boolean }) {
  const t = useTranslations("pokemonDemo");
  return (
    <div className={s.row}>
      {cards.map((card, i) => (
        <div className={s.pull} key={card.entry.id} data-pull>
          <Face {...card} still />
          {live ? (
            <Reveal
              kind={rarity[card.rank]}
              shiny={card.shiny && i === 4}
              fresh={card.fresh}
            />
          ) : (
            card.fresh && <span className={pack.newBadge}>{t("new")}</span>
          )}
        </div>
      ))}
    </div>
  );
}

export function Batch({
  open,
  cards,
  series,
  actions,
}: {
  cards: Card[];
  open: () => boolean;
  series: Series;
  actions: ReactNode;
}) {
  const t = useTranslations("pokemonDemo");
  const reduced = useReducedMotion();
  const [packet, setPacket] = useState(0);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"stack" | "tear" | "show" | "exit">(
    "stack",
  );
  const [motion, setMotion] = useState<ReturnType<typeof paperMotion>[]>([]);
  const group = cards.slice(index * 5, index * 5 + 5);
  const best = group[4];
  function advance() {
    if (phase === "stack" && open()) {
      setMotion(Array.from({ length: total }, (_, i) => paperMotion(i)));
      setPhase("tear");
    }
    if (phase === "show") setPhase("exit");
  }
  useEffect(() => {
    if (phase === "tear" && reduced) {
      const frame = requestAnimationFrame(() => setPhase("show"));
      return () => cancelAnimationFrame(frame);
    }
    if (phase !== "exit") return;
    const timer = window.setTimeout(
      () => {
        setIndex((i) => i + 1);
        setPhase("show");
      },
      reduced ? 0 : 320,
    );
    return () => window.clearTimeout(timer);
  }, [phase, reduced]);

  if (index >= total)
    return (
      <div className={s.summary} data-batch-summary>
        <h1 className="text-xl font-semibold">
          {t("summary")} · {t("tenPacks")}
        </h1>
        <div className={s.results} tabIndex={0}>
          {Array.from({ length: total }, (_, i) => (
            <section key={i}>
              <h2 className="font-medium text-muted-foreground">
                {t("packNumber", { number: i + 1 })}
              </h2>
              <Row cards={cards.slice(i * 5, i * 5 + 5)} />
            </section>
          ))}
        </div>
        {actions}
      </div>
    );
  const revealed = phase === "show" || phase === "exit";
  const progress = revealed ? index : packet;
  return (
    <div className={s.batch} data-batch={index + 1}>
      <div
        className={s.steps}
        aria-label={t("packNumber", { number: progress + 1 })}
        role="group"
      >
        {Array.from({ length: total }, (_, i) => (
          <span key={i} data-active={i <= progress} />
        ))}
      </div>
      <div
        className={s.round}
        role="button"
        tabIndex={0}
        aria-label={
          phase === "show" && index === total - 1 ? t("seeSummary") : t("open")
        }
        onClick={advance}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (!e.repeat) advance();
          }
        }}
        aria-disabled={phase === "tear" || phase === "exit"}
        data-phase={phase}
      >
        {revealed && (
          <>
            <div
              aria-hidden
              className={pack.scene}
              data-batch-halo
              data-rarity={rarity[best.rank]}
            />
            <Row key={index} cards={group} live />
          </>
        )}
        {!revealed &&
          Array.from({ length: total }, (_, i) => (
            <div
              key={i}
              className={s.packet}
              data-packet={i + 1}
              data-open={(phase === "tear" && i <= packet) || undefined}
              style={
                {
                  zIndex: total - i,
                  ...motion[i],
                  "--stack-offset": Math.max(0, packet - i) * 1.65 + "%",
                } as CSSProperties
              }
              onAnimationStart={(event) => {
                if ((event.target as Element).hasAttribute("data-seam"))
                  setPacket(i);
              }}
              onAnimationEnd={(event) => {
                if (i === total - 1 && event.target === event.currentTarget)
                  setPhase("show");
              }}
            >
              <Pack
                collection={series}
                tear={i === 0 && phase === "stack" ? advance : undefined}
              />
            </div>
          ))}
      </div>
      <div key="transport" className={s.transport}>
        <Button
          variant="secondary"
          className="size-11"
          aria-label={t("seeSummary")}
          onClick={() => {
            if (cards.length || open()) setIndex(total);
          }}
        >
          <FastForward />
        </Button>
      </div>
    </div>
  );
}
