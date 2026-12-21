"use client";
import { openingEffect } from "./opening-effect";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { FastForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Face,
  FrontPreview,
  RevealScene,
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

import { packSize } from "./album";

const total = 10;

// Sample once per opening so React updates never change a packet in flight.
function paperMotion(i: number) {
  const sway = Math.random() * 2 - 1;
  const angle = Math.random() * 2 - 1;
  return {
    "--tilt": sway * 3 + "deg",
    "--drift": sway * 2.6 + "%",
    "--settle": 8 + Math.random() * 1.5 + "%",
    "--twist": angle * 15 + sway * 4 + "deg",
    "--lift": angle * 27 + "dvh",
    "--flutter": Math.random() * 6 - 3 + "deg",
    "--leave": 2370 + i * 9 + "ms",
    "--drop-delay":
      (i === 0 ? 0 : 420 + (i - 1) * 201 + Math.random() * 38 - 19) + "ms",
  };
}

function Row({
  cards,
  onReady,
  focus,
}: {
  cards: Card[];
  onReady?: () => void;
  focus?: Card;
}) {
  const t = useTranslations("pokemonDemo");
  const live = Boolean(onReady);
  const row = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    const root = row.current;
    if (!onReady || !root) return;
    // Measure the actual grid so the same deal works with both one and two rows.
    const bounds = root.getBoundingClientRect();
    const centerX = bounds.left + bounds.width / 2;
    const centerY = bounds.top + bounds.height / 2;
    const size = Math.min(
      root.clientWidth * 0.9,
      window.innerHeight * 0.48,
      416,
    );
    const animations = reduced
      ? []
      : Array.from(root.children).map((el, i) => {
          const rect = el.getBoundingClientRect();
          const x = centerX - rect.left - rect.width / 2;
          const y = centerY - rect.top - rect.height / 2;
          const start =
            "translate(" +
            x +
            "px," +
            y +
            "px) scale(" +
            size / rect.width +
            ")";
          return el.animate(
            [
              { transform: start, opacity: i === 0 ? 1 : 0, offset: 0 },
              { transform: start, opacity: 1, offset: 0.12 },
              { transform: "none", opacity: 1, offset: 1 },
            ],
            {
              delay: 360 + i * 55,
              duration: 620,
              fill: "backwards",
              easing: "cubic-bezier(.22,.75,.22,1)",
            },
          );
        });
    let disposed = false;
    let timer: number | undefined;
    // Wait for the actual deal, independently of any looping card effects.
    void Promise.allSettled(
      animations.map((animation) => animation.finished),
    ).then(() => {
      if (!disposed) timer = window.setTimeout(onReady, 1000);
    });
    return () => {
      disposed = true;
      window.clearTimeout(timer);
      animations.forEach((animation) => animation.cancel());
    };
  }, [onReady, reduced]);
  return (
    <div className={s.row} ref={row}>
      {cards.map((card, i) => (
        <FrontPreview card={card} key={i}>
          <button
            type="button"
            className={s.pull}
            style={{ zIndex: cards.length - i }}
            data-pull
          >
            <Face {...card} still eager={live} />
            {live ? (
              <Reveal
                kind={rarity[card.rank]}
                effect={openingEffect(cards, card)}
                slot={i}
                wave={card === focus}
                shiny={card.shiny}
                fresh={card.fresh}
              />
            ) : (
              card.fresh && <span className={pack.newBadge}>{t("new")}</span>
            )}
          </button>
        </FrontPreview>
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
  open: () => boolean | Promise<boolean>;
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
  const [readyIndex, setReadyIndex] = useState(-1);
  const markReady = useCallback(() => setReadyIndex(index), [index]);
  const canAdvance = phase === "show" && readyIndex === index;
  const [motion, setMotion] = useState<ReturnType<typeof paperMotion>[]>([]);
  const group = cards.slice(index * packSize, index * packSize + packSize);
  // Only the focus card triggers the theme wave.
  const best = group.reduce<Card | undefined>((top, card) => {
    if (!top || (card.shiny !== top.shiny ? card.shiny : card.rank > top.rank))
      return card;
    return top;
  }, undefined);
  async function advance() {
    if (phase === "stack" && (await open())) {
      setMotion(Array.from({ length: total }, (_, i) => paperMotion(i)));
      setPhase("tear");
    }
    if (canAdvance) setPhase("exit");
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
              <Row cards={cards.slice(i * packSize, i * packSize + packSize)} />
            </section>
          ))}
        </div>
        {actions}
      </div>
    );
  const revealed = phase === "show" || phase === "exit";
  const nextLabel = index === total - 1 ? t("seeSummary") : t("nextPack");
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
        role={revealed ? "group" : "button"}
        tabIndex={revealed ? undefined : 0}
        aria-label={revealed ? nextLabel : t("open")}
        onClick={revealed ? undefined : advance}
        onKeyDown={(e) => {
          if (revealed) return;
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
            <button
              type="button"
              data-advance
              className="col-start-1 row-start-1 size-full cursor-pointer"
              disabled={!canAdvance}
              aria-hidden="true"
              tabIndex={-1}
              onClick={advance}
            />
            {best && (
              <RevealScene
                effect={openingEffect(group)}
                kind={rarity[best.rank]}
                shiny={best.shiny}
                batch
              />
            )}
            <Row key={index} cards={group} onReady={markReady} focus={best} />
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
                batch
                released={phase === "tear" && i <= packet ? i + 1 : 0}
                collection={series}
                tear={i === 0 && phase === "stack" ? advance : undefined}
              />
            </div>
          ))}
      </div>
      <div key="transport" className={s.transport} data-pack-footer>
        {revealed && (
          <Button
            className="min-h-11 max-w-[calc(100%-7rem)] whitespace-normal"
            disabled={!canAdvance}
            onClick={advance}
          >
            {nextLabel}
          </Button>
        )}
        <Button
          variant="secondary"
          className="absolute right-0 size-11"
          aria-label={t("seeSummary")}
          onClick={async () => {
            if (cards.length || (await open())) setIndex(total);
          }}
        >
          <FastForward />
        </Button>
      </div>
    </div>
  );
}
