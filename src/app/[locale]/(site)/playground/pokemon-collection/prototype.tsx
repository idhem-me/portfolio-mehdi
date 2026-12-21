"use client";
import { LayoutGrid, List } from "lucide-react";
import {
  CardFilters,
  matchesRarity,
  none,
  rarity,
  type Selections,
} from "../../../pokemon/card-filters";
import { GooMenu } from "../../../pokemon/goo-menu";
import { Choice } from "../../../pokemon/choice";
import { PokemonTypes } from "@/features/pokemon/pokemon-types";
import { openingEffect, type Effect } from "../../../pokemon/opening-effect";
import { MotionBackground } from "../../../pokemon/motion-background";
import { Foil } from "./foil";
import { CardLight, Reveal } from "./reveal";
import sPack from "./pack.module.css";
import { motion, useReducedMotion } from "motion/react";
import { PackPicker } from "./pack-grid";
import { Pack, series, type Series } from "./pack";
import { Switch } from "@/components/ui/switch";
import Image from "next/image";
import {
  type ReactNode,
  Fragment,
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import type { PokemonEntry } from "@/features/pokemon/data";
import { deck, ticket, fan } from "./motion";
import s from "./prototype.module.css";

export { rarity };
export function RevealScene({
  kind,
  shiny,
  batch = false,
  effect,
}: {
  effect?: Effect;
  kind: string;
  shiny: boolean;
  batch?: boolean;
}) {
  return (
    <div
      aria-hidden
      className={sPack.scene}
      data-rarity={kind}
      data-shiny-scene={shiny || undefined}
      data-batch-halo={batch || undefined}
      data-sky={effect}
    >
      {effect && <MotionBackground key={effect} effect={effect} />}
      <span />
    </div>
  );
}
export const Collection = createContext<Card[]>([]);
const starter = [4, 5, 6];
const families = [starter, starter, [129, 130], starter, [150], [151]];
export type Card = {
  fresh?: boolean;
  copies?: number;
  family?: number[];
  entry: PokemonEntry;
  rank: number;
  shiny: boolean;
};
export const Animations = createContext<ReadonlySet<number>>(new Set());

function artSource(entry: PokemonEntry, shiny: boolean, animated: boolean) {
  return animated
    ? `/pokemon/animated/${shiny ? "shiny" : "normal"}/${entry.id}.gif`
    : "/pokemon/" + (shiny ? entry.shiny : entry.sprite);
}

function useWarmHand(cards: Card[]) {
  const animations = useContext(Animations);
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    const images = cards.map(({ entry, shiny }) => {
      const image = new window.Image();
      image.src = artSource(
        entry,
        shiny,
        !reduced && animations.has(shiny ? -entry.id : entry.id),
      );
      void image.decode().catch(() => {});
      return image;
    });
    return () => {
      images.length = 0;
    };
  }, [cards, animations, reduced]);
}

export function Illustration({
  entry,
  shiny,
  small = false,
  eager = false,
}: Pick<Card, "entry" | "shiny"> & { small?: boolean; eager?: boolean }) {
  const animations = useContext(Animations);
  const id = shiny ? -entry.id : entry.id;
  const [failed, setFailed] = useState<number | null>(null);
  const animated = !useReducedMotion() && animations.has(id) && failed !== id;
  const size = small ? 52 : 96;
  return (
    <Image
      draggable={false}
      unoptimized
      src={artSource(entry, shiny, animated)}
      loading={eager ? "eager" : "lazy"}
      decoding={eager ? "sync" : "async"}
      onError={animated ? () => setFailed(id) : undefined}
      width={size}
      height={size}
      alt={small ? entry.name : ""}
    />
  );
}

function Identity({ entry, rank, shiny }: Card) {
  const t = useTranslations("pokemonDemo");
  return (
    <span className={s.footer}>
      <span>
        {entry.name}
        <small dir="ltr">
          #{String(entry.dexId ?? entry.id).padStart(4, "0")}
        </small>
      </span>
      {entry.dexId ? (
        <span className="inline-flex shrink-0 items-center gap-1">
          <span className={s.secretBadge} title={t("secret")} data-secret-badge>
            <span aria-hidden>S</span>
            <span className="sr-only">{t("secret")}</span>
          </span>
          {shiny && (
            <span className={s.star} data-shiny-star>
              <span aria-hidden>✦</span>
              <span className="sr-only">{t("shiny")}</span>
            </span>
          )}
        </span>
      ) : (
        <span
          data-rarity-dot={!shiny || undefined}
          className={shiny ? s.star : s.dot}
          title={t(rarity[rank])}
        >
          {shiny && (
            <>
              <span aria-hidden>✦</span>
              <span className="sr-only">{t("shiny")}</span>
            </>
          )}
          <span className="sr-only">{t(rarity[rank])}</span>
        </span>
      )}
    </span>
  );
}
export function Face({
  entry,
  rank,
  shiny,
  still,
  eager,
}: Card & { still?: boolean; eager?: boolean }) {
  return (
    <span
      className={s.card}
      data-rank={rank}
      data-shiny={shiny}
      data-secret={entry.dexId ? true : undefined}
      data-foil={
        entry.dexId
          ? "secret"
          : shiny
            ? "gold"
            : rank >= 4
              ? "prism"
              : undefined
      }
    >
      {entry.dexId ? (
        <span aria-hidden className={s.secretFoil} data-shiny={shiny} />
      ) : (
        (shiny || rank >= 4) && (
          <span
            aria-hidden
            className={s.foil}
            data-still={shiny ? "vortex" : "prism"}
          />
        )
      )}
      {!still && (entry.dexId || shiny || rank >= 4) && (
        <Foil
          preset={
            shiny
              ? "rainbow"
              : entry.dexId
                ? "shards"
                : rank === 5
                  ? "cosmos"
                  : "gold"
          }
        />
      )}
      <span className={s.art}>
        <Illustration entry={entry} shiny={shiny} eager={eager} />
      </span>
      <Identity {...{ entry, rank, shiny }} />
    </span>
  );
}
function Inspection({
  filterShiny,
  ...initial
}: Card & { filterShiny?: boolean }) {
  const collection = useContext(Collection);
  const [{ entry, rank, shiny, copies, family }, select] = useState(initial);
  const t = useTranslations("pokemonDemo"),
    pokemon = useTranslations("pokemon"),
    types = pokemon.raw("types") as string[];
  const alternate = collection.find(
    (c) =>
      c.entry.id === entry.id &&
      c.shiny !== shiny &&
      (c.shiny ? c.entry.shiny : c.entry.sprite),
  );
  const ref = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => ticket(ref.current!), []);
  return (
    <div className={s.stage}>
      <DialogTitle className="sr-only">
        {entry.name} {shiny && t("shiny")}
      </DialogTitle>
      <div className={s.ticket}>
        <button
          className={s.flip}
          ref={ref}
          aria-pressed="false"
          aria-label={t("flip")}
        >
          <Face {...{ entry, rank, shiny }} />
        </button>
        <div className={s.back} data-rank={rank} inert>
          <Identity {...{ entry, rank, shiny }} />
          {[
            [
              pokemon("type"),
              <PokemonTypes key="types" ids={entry.types} labels={types} />,
            ],
            [
              t("rarity"),
              <span key="rarity" className="flex items-center gap-2">
                {entry.dexId ? (
                  <>S · {t("secret")}</>
                ) : (
                  <>
                    <span className={s.dot} />
                    {t(rarity[rank])}
                  </>
                )}
              </span>,
            ],
            [
              t("generation"),
              series[entry.generation - 1].generation +
                " · " +
                t("regions." + series[entry.generation - 1].name),
            ],
            [t("copies"), copies ?? 3],
          ].map(([label, value]) => (
            <span className="flex justify-between gap-2" key={String(label)}>
              {label}
              <b>{value}</b>
            </span>
          ))}
          {!filterShiny && (
            <div className="flex items-center justify-between">
              {t("shiny")}
              <div className="flex items-center gap-2">
                <b>
                  {shiny
                    ? (copies ?? 1)
                    : (alternate?.copies ?? (alternate ? 1 : 0))}
                </b>
                {alternate && (
                  <Switch
                    dir="ltr"
                    className="pointer-events-auto min-h-11"
                    aria-label={t("shiny")}
                    checked={shiny}
                    onCheckedChange={() => select(alternate)}
                  />
                )}
              </div>
            </div>
          )}
          <div className={s.family} role="group" aria-label={t("family")}>
            <span>{t("family")}</span>
            <div className="flex items-center justify-center gap-1">
              {(family ?? families[rank]).map((id) => {
                const owned =
                  collection.find(
                    (c) => c.entry.id === id && c.shiny === shiny,
                  ) ?? collection.find((c) => c.entry.id === id);
                if (!owned)
                  return <bdi key={id}>#{String(id).padStart(4, "0")}</bdi>;
                return (
                  <button
                    key={id}
                    aria-current={id === entry.id ? "true" : undefined}
                    onClick={() => select(owned)}
                  >
                    <Illustration
                      entry={owned.entry}
                      shiny={owned.shiny}
                      small
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
const previewClass =
  "w-[min(90vw,calc(100dvh-6rem),24rem)] border-0 bg-transparent p-0 shadow-none";

function FrontInspection({ card }: { card: Card }) {
  const ref = useRef<HTMLDivElement>(null);
  const t = useTranslations("pokemonDemo");
  // ticket only enables flipping when the front has a sibling for the back.
  useLayoutEffect(() => ticket(ref.current!), []);
  return (
    <div className={s.stage}>
      <DialogTitle className="sr-only">
        {card.entry.name} {card.shiny && t("shiny")}
      </DialogTitle>
      <div className={s.ticket}>
        <div ref={ref} className={s.flip} data-inspect-front>
          <Face {...card} eager />
        </div>
      </div>
    </div>
  );
}

export function FrontPreview({
  card,
  children,
}: {
  card: Card;
  children: ReactNode;
}) {
  const t = useTranslations("pokemonDemo");
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent
        data-front-preview
        data-slot="pokemon-card-preview"
        aria-describedby={undefined}
        className={previewClass}
      >
        <FrontInspection card={card} />
        <DialogClose className="sr-only">{t("close")}</DialogClose>
      </DialogContent>
    </Dialog>
  );
}
function Recap({ cards }: { cards: Card[] }) {
  const hand = useRef<HTMLDivElement>(null);
  useLayoutEffect(
    () => (cards.length === 5 ? fan(hand.current!) : undefined),
    [cards.length],
  );
  const t = useTranslations("pokemonDemo");
  return (
    <div ref={hand} data-hand className={s.hand}>
      {cards.map((card) => {
        const tile = (
          <button type="button" className={s.tile} data-hand-card>
            {card.fresh !== false && (
              <span className={sPack.newBadge}>{t("new")}</span>
            )}
            <Face {...card} eager still />
          </button>
        );
        const key = card.entry.id + String(card.shiny);
        return cards.length === 6 ? (
          <FrontPreview card={card} key={key}>
            {tile}
          </FrontPreview>
        ) : (
          <Fragment key={key}>{tile}</Fragment>
        );
      })}
    </div>
  );
}

export function ViewSwitch({
  list,
  change,
}: {
  list: boolean;
  change: (list: boolean) => void;
}) {
  const t = useTranslations("pokemonDemo");
  return (
    <div
      role="group"
      aria-label={t("collection")}
      className="inline-flex max-w-full rounded-xl bg-muted p-1"
    >
      {[LayoutGrid, List].map((Icon, i) => (
        <Button
          key={i}
          variant={list === !!i ? "secondary" : "ghost"}
          className="min-h-11 gap-2 aria-pressed:bg-background aria-pressed:shadow-sm"
          aria-pressed={list === !!i}
          onClick={() => change(!!i)}
        >
          <Icon aria-hidden className="size-4" />
          {t(i ? "viewList" : "viewCards")}
        </Button>
      ))}
    </div>
  );
}

export function Grid({
  images = false,
  filterShiny = false,
  reserveOne = false,
  cards,
  list = false,
}: {
  cards: Card[];
  list?: boolean;
  images?: boolean;
  filterShiny?: boolean;
  reserveOne?: boolean;
}) {
  const t = useTranslations("pokemonDemo");
  const types = useTranslations("pokemon").raw("types") as string[];
  return (
    <div
      className={
        images
          ? "grid grid-cols-5 gap-1 sm:gap-3"
          : list
            ? "divide-y rounded-xl border bg-card text-card-foreground"
            : "grid grid-cols-2 gap-3 sm:grid-cols-3"
      }
    >
      {cards.map((card) =>
        card.copies === 0 ? (
          <span
            key={card.entry.id}
            data-missing={card.entry.id}
            aria-label={t("uncollected", { name: card.entry.name })}
            className={`grid ${list ? "min-h-16" : "aspect-square"} place-items-center rounded-lg border border-dashed bg-muted/40 text-[clamp(0.625rem,3vw,0.875rem)] font-medium tabular-nums text-muted-foreground`}
          >
            <bdi>
              #{String(card.entry.dexId ?? card.entry.id).padStart(4, "0")}
            </bdi>
          </span>
        ) : (
          <Dialog key={card.entry.id + String(card.shiny)}>
            <DialogTrigger
              aria-label={
                images
                  ? card.entry.name + " · " + t(card.shiny ? "shiny" : "normal")
                  : undefined
              }
              className={
                images
                  ? "grid aspect-square min-h-11 w-full place-items-center rounded-lg hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring [&_img]:w-full [&_img]:[image-rendering:pixelated]"
                  : list
                    ? "flex w-full items-center gap-3 px-3 py-2 text-start hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                    : s.tile
              }
            >
              {images ? (
                <Illustration {...card} />
              ) : list ? (
                <>
                  <Illustration {...card} small />
                  <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center">
                    <span className="flex flex-1 flex-wrap items-baseline gap-x-2">
                      <bdi className="text-xs tabular-nums text-muted-foreground">
                        #
                        {String(card.entry.dexId ?? card.entry.id).padStart(
                          4,
                          "0",
                        )}
                      </bdi>
                      <span className="font-semibold">{card.entry.name}</span>
                      {card.entry.dexId && (
                        <span
                          className={s.secretBadge + " " + s.listMark}
                          title={t("secret")}
                        >
                          S
                        </span>
                      )}
                      {card.shiny && (
                        <span className="text-xs text-muted-foreground">
                          <span
                            aria-hidden
                            className={s.star + " " + s.listMark}
                          >
                            ✦
                          </span>{" "}
                          {t("shiny")}
                        </span>
                      )}
                    </span>
                    <span className="text-xs sm:w-48">
                      <PokemonTypes ids={card.entry.types} labels={types} />
                    </span>
                  </span>
                  <bdi className="text-sm font-medium tabular-nums">
                    ×{(card.copies ?? 1) - (reserveOne ? 1 : 0)}
                  </bdi>
                </>
              ) : (
                <Face {...card} still />
              )}
            </DialogTrigger>
            <DialogContent
              data-slot="pokemon-card-preview"
              aria-describedby={undefined}
              className={previewClass}
            >
              <Inspection {...card} filterShiny={filterShiny} />
              <DialogClose className="sr-only">{t("close")}</DialogClose>
            </DialogContent>
          </Dialog>
        ),
      )}
    </div>
  );
}
function PackPreview({
  tapSeal,
  collection,
  bounds,
  opening,
  tear,
}: {
  tapSeal: boolean;
  collection: Series;
  bounds?: DOMRect;
  opening: boolean;
  tear: () => void;
}) {
  const front = useRef<HTMLDivElement>(null);
  const latest = useRef(tear);
  useLayoutEffect(() => {
    latest.current = tear;
  }, [tear]);
  useLayoutEffect(() => {
    if (!opening)
      return ticket(
        front.current!,
        tapSeal ? undefined : () => latest.current(),
      );
  }, [opening, tapSeal]);
  return (
    <div className={sPack.preview} inert={opening}>
      <div className={s.ticket}>
        <div ref={front} data-pack-front>
          <Pack
            collection={collection}
            tapSeal={tapSeal}
            bounds={bounds}
            opening={opening}
            tear={tear}
          />
        </div>
      </div>
    </div>
  );
}

export function Booster({
  cards,
  game,
}: {
  cards: Card[];
  game?: {
    progress: (index: number, count: number) => ReactNode;
    choose: (select: (item: Series, bounds?: DOMRect) => void) => ReactNode;
    open: () => boolean | Promise<boolean>;
    keyboardOpen: (tear: () => void) => ReactNode;
    actions: ReactNode;
    batch: (item: Series, open: () => boolean | Promise<boolean>) => ReactNode;
    quantity: 1 | 10;
    gift?: Series;
  };
}) {
  const t = useTranslations("pokemonDemo");
  const [collection, setCollection] = useState<Series | null>(
    game?.gift ?? null,
  );
  const [origin, setOrigin] = useState<DOMRect>();
  const [picked, setPicked] = useState<DOMRect | null>(null);
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<"sealed" | "opening" | "ready">(
    game?.gift ? (reduced ? "ready" : "opening") : "sealed",
  );
  const ready = phase === "ready";
  const sealed = phase === "sealed";
  const root = useRef<HTMLDivElement>(null);
  const controller = useRef<ReturnType<typeof deck> | null>(null);
  useWarmHand(cards);
  const current = cards[index];
  const showing = sealed || !!current;
  useLayoutEffect(() => {
    if (!ready || !root.current) return;
    const d = deck(root.current, () => setIndex((i) => i + 1));
    controller.current = d;
    return () => {
      controller.current = null;
      d.dispose();
    };
  }, [index, ready]);
  const inGame = !!game;
  useLayoutEffect(() => {
    const pile = root.current;
    if (!inGame || !ready || !pile) return;
    function onPageClick(event: MouseEvent) {
      const target = event.target;
      if (
        event.defaultPrevented ||
        !(target instanceof Element) ||
        pile?.closest("[hidden]") ||
        target.closest(
          'a, button, input, select, textarea, label, [contenteditable], [role="button"], [role="menu"], [role="dialog"], [role="tab"]',
        )
      )
        return;
      controller.current?.eject(1);
    }
    document.addEventListener("click", onPageClick);
    return () => document.removeEventListener("click", onPageClick);
  }, [inGame, ready, showing]);

  async function tear() {
    if (sealed && collection && (!game || (await game.open())))
      setPhase(reduced ? "ready" : "opening");
  }
  function replay() {
    setPicked(null);
    setPhase("sealed");
    setIndex(0);
  }
  if (!collection && game)
    return game.choose((item, bounds) => {
      setOrigin(bounds);
      setCollection(item);
    });
  if (!collection)
    return (
      <div className="space-y-5 text-center">
        <p className="font-medium">{t("chooseSeries")}</p>
        <div className="flex flex-wrap justify-center gap-6 py-5">
          {series.slice(0, 1).map((item) => (
            <button
              type="button"
              key={item.id}
              data-collection={item.id}
              className={sPack.series}
              aria-label={`${item.id} ${t("regions." + item.name)} · ${t("generation")} ${item.generation}`}
              onClick={() => setCollection(item)}
            >
              <Pack collection={item} />
              <span className="mt-5 block text-sm font-medium">
                {t("generation")} {item.generation}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  if (game?.quantity === 10) return game.batch(collection, game.open);
  if (!picked && !game?.gift)
    return (
      <PackPicker origin={origin} collection={collection} pick={setPicked} />
    );

  const kind = current ? rarity[current.rank] : "";
  const effect = current && ready ? openingEffect(cards, current) : undefined;
  return (
    <div className="space-y-4 text-center">
      {ready && current && (
        <RevealScene effect={effect} kind={kind} shiny={current.shiny} />
      )}
      {game && ready && !current && (
        <h1 className="text-xl font-semibold">
          {t("summary")} · {t("onePack")}
        </h1>
      )}
      {showing ? (
        <>
          {ready && current && game?.progress(index, cards.length)}
          <div data-stage className={sPack.stage}>
            {!sealed && (
              <motion.div
                className={s.stack}
                role="button"
                tabIndex={ready ? 0 : -1}
                aria-label={t("next")}
                aria-disabled={!ready}
                onClick={(event) => {
                  // Pointer gestures are handled by deck, including short taps.
                  if (event.detail === 0) controller.current?.eject(1);
                }}
                onKeyDown={(event) => {
                  if (
                    !["Enter", " ", "ArrowRight", "ArrowLeft"].includes(
                      event.key,
                    )
                  )
                    return;
                  event.preventDefault();
                  if (!event.repeat)
                    controller.current?.eject(
                      event.key === "ArrowLeft" ? -1 : 1,
                    );
                }}
                initial={ready ? false : { y: "10%", scale: 0.73, rotate: 0 }}
                animate={{ y: "0%", scale: 1, rotate: 0 }}
                transition={{
                  delay: 0.16,
                  type: "spring",
                  stiffness: 150,
                  damping: 20,
                }}
                onAnimationComplete={() => {
                  if (phase === "opening") setPhase("ready");
                }}
              >
                <div
                  className={s.pile}
                  ref={root}
                  aria-hidden
                  data-pile={ready || undefined}
                >
                  {cards.slice(index, index + 3).map((card, i) => {
                    const depth = Math.min(3, i);
                    return (
                      <div
                        key={index + i}
                        style={{
                          zIndex: 5 - i,
                          transform: `scale(${1 - depth * 0.055})`,
                        }}
                      >
                        <Face {...card} eager still={i > 0} />
                        {i === 0 && ready && (
                          <Reveal
                            effect={effect}
                            kind={kind}
                            shiny={current.shiny}
                            fresh={current.fresh}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}
            {!ready && (
              <PackPreview
                tapSeal={!game}
                collection={collection}
                bounds={picked ?? undefined}
                opening={!sealed}
                tear={tear}
              />
            )}
          </div>
          {!game && !ready && <p className="text-sm">{t("tear")}</p>}
        </>
      ) : (
        <Recap cards={cards} />
      )}
      <div className="flex min-h-14 flex-wrap items-center justify-center gap-4">
        {!game && ready && current && <p className="text-sm">{t("hint")}</p>}
        <span
          aria-live="polite"
          className={current || game ? "sr-only" : "font-mono text-sm"}
        >
          {ready &&
            (current ? (
              <>
                {index + 1} / {cards.length}
                <span className="sr-only">
                  {current.fresh !== false && t("new")} {current.entry.name}{" "}
                  {t(current.entry.dexId ? "secret" : rarity[current.rank])}{" "}
                  {current.shiny && t("shiny")}
                </span>
              </>
            ) : (
              t("summary")
            ))}
        </span>
        {sealed &&
          (game ? (
            game.keyboardOpen(tear)
          ) : (
            <Button className="min-h-11" onClick={tear}>
              {t("open")}
            </Button>
          ))}
        {ready &&
          !current &&
          (game ? (
            game.actions
          ) : (
            <Button className="min-h-11" onClick={replay}>
              {t("replay")}
            </Button>
          ))}
      </div>
    </div>
  );
}
export default function Prototype({
  entries,
  secret,
}: {
  entries: PokemonEntry[];
  secret: PokemonEntry;
}) {
  const t = useTranslations("pokemonDemo"),
    p = useTranslations("pokemon");
  const [list, setList] = useState(false);
  const [filters, apply] = useState(none);
  const [sparkle, setSparkle] = useState(false);
  const [play, replayEffect] = useState(0);
  const [effect, setEffect] = useState<Effect>("heatwave");
  const [demo, setDemo] = useState("normal");
  const cards = [false, true].flatMap((shiny) =>
    entries.map((entry, rank) => ({ entry, rank, shiny })),
  );
  function matches({ rarity: ranks, type }: Selections) {
    return cards.filter(
      ({ rank, shiny, entry }) =>
        matchesRarity(ranks, { entry, rank, shiny }) &&
        (!type.length || entry.types.some((id) => type.includes(String(id)))),
    );
  }
  return (
    <Collection.Provider value={cards}>
      <section className="mx-auto w-full max-w-3xl space-y-8 overflow-clip px-4 py-8 sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight">
          {p("pokedex")} · {t("collection")}
        </h1>
        <section
          id="opening"
          className={
            sPack.opening +
            " relative isolate space-y-4 overflow-clip rounded-2xl border bg-muted/40 p-4"
          }
        >
          <h2 className="text-lg font-semibold">{t("opening")}</h2>
          <Booster cards={[0, 3, 4, 5, 9].map((i) => cards[i])} />
        </section>
        <div
          id="pokemon-backgrounds"
          className="grid grid-cols-2 gap-2 sm:grid-cols-4"
        >
          {[...rarity, "shiny"].map((kind) => (
            <div
              key={kind}
              className="relative isolate grid h-24 place-items-center overflow-hidden rounded-xl border text-sm font-medium"
            >
              <RevealScene kind={kind} shiny={kind === "shiny"} />
              {t(kind)}
            </div>
          ))}
        </div>
        <section id="pokemon-motion" className="scroll-mt-20 space-y-3">
          <div className="flex flex-wrap gap-2">
            {(["heatwave", "grainient", "aurora", "spiral"] as const).map(
              (fx) => (
                <button
                  type="button"
                  className="min-h-11 rounded-xl border px-3 text-sm aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                  key={fx}
                  aria-pressed={effect === fx}
                  onClick={() => {
                    setEffect(fx);
                    replayEffect((n) => n + 1);
                  }}
                >
                  {fx === "aurora"
                    ? "God Pack"
                    : t(
                        fx === "spiral"
                          ? "secret"
                          : fx === "grainient"
                            ? "ultra"
                            : "legend",
                      )}
                </button>
              ),
            )}
            <button
              type="button"
              className="min-h-11 rounded-xl border px-3 text-sm aria-pressed:bg-primary aria-pressed:text-primary-foreground"
              aria-pressed={sparkle}
              onClick={() => {
                setSparkle((v) => !v);
                replayEffect((n) => n + 1);
              }}
            >
              {t("shiny")}
            </button>
          </div>
          <div className="relative isolate grid min-h-80 place-items-center overflow-hidden rounded-xl border py-10">
            <RevealScene
              kind={effect === "heatwave" ? "legend" : "ultra"}
              shiny={sparkle}
              effect={effect}
            />
            <div
              key={play}
              className="relative aspect-square w-3/5 max-w-60 [container-type:inline-size]"
            >
              <Face
                {...(effect === "spiral"
                  ? { entry: secret, rank: 5 }
                  : cards[effect === "heatwave" ? 4 : 5])}
                shiny={sparkle}
                still
              />
              <CardLight effect={effect} shiny={sparkle} />
            </div>
          </div>
        </section>
        <div id="pokemon-choice" className="max-w-sm">
          <Choice
            label={t("collection")}
            value={demo}
            options={["normal", "shiny"].map((value) => ({
              value,
              label: t(value),
            }))}
            onChange={setDemo}
          />
        </div>
        <section
          id="pokemon-goo"
          className="relative min-h-80 rounded-2xl border p-4"
        >
          <h2 className="text-lg font-semibold">{t("market.title")}</h2>
          <GooMenu demo />
        </section>
        <section id="pokemon-filters" className="grid grid-cols-2 gap-3">
          <CardFilters
            value={filters}
            onApply={apply}
            count={(draft) => matches(draft).length}
          />
        </section>
        <section id="collection" className="space-y-4">
          <ViewSwitch list={list} change={setList} />
          <h2 className="text-xl font-semibold">{t("collection")}</h2>
          {[0, 6].map((i) => (
            <div key={i}>
              <h3 className="mb-3 text-sm font-medium">
                {t(i ? "shiny" : "normal")}
              </h3>
              <Grid
                list={list}
                cards={matches(filters).filter(
                  (card) => card.shiny === Boolean(i),
                )}
              />
            </div>
          ))}
        </section>
      </section>
    </Collection.Provider>
  );
}
