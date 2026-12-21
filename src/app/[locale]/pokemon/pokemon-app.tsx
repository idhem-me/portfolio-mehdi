"use client";

import { generationLimit } from "./rotation";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Package,
  Timer,
  Coins,
  PackagePlus,
  Sparkles,
  Crown,
  LayoutGrid,
  List,
  Images,
  SlidersHorizontal,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";
import { PokemonMenu } from "./pokemon-menu";
import { specials } from "@/features/pokemon/appearances";
import { Input } from "@/components/ui/input";
import type { PokemonEntry } from "@/features/pokemon/data";
import {
  Animations,
  Booster,
  Grid,
  Collection,
  rarity,
  type Card,
} from "../(site)/playground/pokemon-collection/prototype";
import { series as allSeries } from "../(site)/playground/pokemon-collection/pack";
import { Carousel, Navigation } from "./controls";
import {
  collectionHost,
  localCollectionOrigin,
} from "@/features/pokemon/domain";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { accountPath, cloudAlbum, loadCloud } from "./cloud";
import { AccountMenu } from "./account-menu";
import { AboutPage } from "./about-page";
import { ProfilePage } from "./player-profile";
import { GooMenu } from "./goo-menu";
import {
  CardFilters,
  matchesRarity,
  none,
  type Selections,
} from "./card-filters";
import { Choice } from "./choice";
import { Launch } from "./launch";
import { DuplicateSale } from "./duplicate-sale";
import { Market } from "./market";
import { Trades, useInbox } from "./trades";
import { OddsPage } from "./odds-page";
import { Settings } from "./settings";
import { Batch } from "./batch";
import {
  describe,
  sellDuplicates,
  purchase,
  balance,
  prices,
  bundles,
  packCounts,
  refillCoins,
  canClaim,
  type StoreAction,
  drawPacks,
  stock,
  interval,
  type Album,
} from "./album";
import s from "./game.module.css";

const series = allSeries.slice(0, generationLimit);
const singlesKey = "pokemon-guest-singles-v1";
function LoginPrompt({
  accounts,
  dismiss,
}: {
  accounts: boolean;
  dismiss: () => void;
}) {
  const t = useTranslations("pokemonDemo");
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) dismiss();
      }}
    >
      <DialogContent className="space-y-4">
        <DialogTitle className="text-xl font-semibold">
          {t("saveAlbum")}
        </DialogTitle>
        <DialogDescription className="text-sm text-muted-foreground">
          {t("syncAlbum")}
        </DialogDescription>
        {!accounts && (
          <p className="text-sm">
            {t(location.host === collectionHost ? "cloudError" : "localLogin")}
          </p>
        )}
        <Button
          className="min-h-11 w-full"
          disabled={!accounts}
          onClick={() => location.assign(accountPath + "/login")}
        >
          {t("googleLogin")}
        </Button>
        <Button
          className="min-h-11 w-full"
          variant="secondary"
          onClick={dismiss}
        >
          {t("guestContinue")}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

const storage = "pokemon-collection-v1";
function readAlbum(): Album | null {
  try {
    const value = JSON.parse(localStorage.getItem(storage) ?? "null");
    if (
      value &&
      Number.isSafeInteger(value.since) &&
      Number.isSafeInteger(value.spent) &&
      value.spent >= 0 &&
      (value.claimedDay === undefined ||
        (Number.isSafeInteger(value.claimedDay) && value.claimedDay >= 0)) &&
      (value.coins === undefined ||
        (Number.isSafeInteger(value.coins) && value.coins >= 0)) &&
      (value.bonus === undefined ||
        (Number.isSafeInteger(value.bonus) && value.bonus >= 0)) &&
      value.counts &&
      typeof value.counts === "object"
    )
      return value;
  } catch {}
  return null;
}
function save(value: Album) {
  try {
    localStorage.setItem(storage, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
}
function formGroup(id: number) {
  const form = specials.get(id);
  if (!form) return "";
  if (form.label.startsWith("mega")) return "mega";
  return form.label === "gmax" ? "gmax" : "other";
}
const emptyFilters = {
  generation: "",

  display: "",
  form: "",
};
function Library({
  children,
  cards,
  active,
  entries,
}: {
  cards: Card[];
  children?: React.ReactNode;
  active: boolean;
  entries: PokemonEntry[];
}) {
  const t = useTranslations("pokemonDemo"),
    p = useTranslations("pokemon");
  const viewKey = "pokemon-collection-view";
  const modes = ["cards", "list", "images"] as const;
  type Mode = (typeof modes)[number];
  const [view, setView] = useState<Mode>(() => {
    try {
      const saved = localStorage.getItem(viewKey);
      return saved === "cards" || saved === "list" ? saved : "images";
    } catch {
      return "images";
    }
  });
  function changeView(next: Mode) {
    setView(next);
    try {
      localStorage.setItem(viewKey, next);
    } catch {
      /* Session only */
    }
  }
  const [descending, setDescending] = useState(false);
  const SortIcon = descending ? ArrowDown : ArrowUp;
  const sortLabel = t(descending ? "dexAsc" : "dexDesc");
  const [query, search] = useState("");
  const [filters, set] = useState(emptyFilters);
  const [selected, select] = useState(none);
  const images = view === "images";
  const forms = [
    ...new Set(cards.map((c) => formGroup(c.entry.id)).filter(Boolean)),
  ];
  const form = forms.find((value) => value === filters.form) ?? "";
  const normalized = normalize(query);
  function results({ rarity: ranks, type: types }: Selections) {
    const owned = new Map<number, Card[]>();
    const shiny = ranks.includes("shiny");
    for (const card of cards) {
      if (!matchesRarity(ranks, card)) continue;
      const group = owned.get(card.entry.id) ?? [];
      group.push(card);
      owned.set(card.entry.id, group);
    }
    const visible = active
      ? entries.flatMap((entry): Card[] => {
          if (
            (filters.generation &&
              entry.generation !== Number(filters.generation)) ||
            (types.length &&
              !entry.types.some((id) => types.includes(String(id)))) ||
            (form && formGroup(entry.id) !== form) ||
            (!normalize(entry.name).includes(normalized) &&
              !String(entry.dexId ?? entry.id)
                .padStart(4, "0")
                .includes(query.trim().replace(/^#/, "")))
          )
            return [];
          const group = owned.get(entry.id);
          if (group)
            return filters.display === "missing"
              ? []
              : images
                ? [group[0]]
                : group;
          if (entry.dexId || filters.display === "owned") return [];
          const card = describe(entry);
          if (ranks.length && !shiny && !ranks.includes(rarity[card.rank]))
            return [];
          return [{ ...card, shiny, copies: 0 }];
        })
      : [];
    return { owned, visible };
  }
  const { owned, visible } = results(selected);
  // Keep different versions of the same Pokédex number together.
  visible.sort(
    (a, b) =>
      (descending ? -1 : 1) *
      ((a.entry.dexId ?? a.entry.id) - (b.entry.dexId ?? b.entry.id)),
  );
  const orderedSeries = descending ? [...series].reverse() : series;
  const generations = series.map((item, i) =>
    i === 0
      ? t("firstGen")
      : i === 1
        ? t("secondGen")
        : i === 2
          ? t("thirdGen")
          : t("regions." + item.name),
  );
  const options = (labels: string[]) =>
    labels.map((label, i) => ({ label, value: String(i + 1) }));
  const all = { value: "", label: t("allCards") };
  const fields: {
    key: keyof typeof filters;
    label: string;
    options: { label: string; value: string }[];
  }[] = [
    {
      key: "generation",
      label: p("generation"),
      options: [all, ...options(generations)],
    },
    {
      key: "display",
      label: t("displayCards"),
      options: [
        { value: "", label: t("allSlots") },
        { value: "owned", label: t("ownedCards") },
        { value: "missing", label: t("missingOnly") },
      ],
    },
  ];
  if (forms.length)
    fields.push({
      key: "form",
      label: t("formFilter"),
      options: [
        all,
        ...forms.map((value) => ({
          value,
          label: value === "other" ? t("otherForms") : t("special." + value),
        })),
      ],
    });
  const applied =
    selected.rarity.length +
    selected.type.length +
    fields.filter(({ key }) => (key === "form" ? form : filters[key])).length +
    Number(!!query.trim());
  const count = owned.size;
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t("collection")}</h1>
        <span className="tabular-nums text-muted-foreground">
          {count} / {entries.filter((e) => !e.dexId).length}
        </span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label={t("collection")}
          className="inline-flex max-w-full rounded-xl bg-muted p-1"
        >
          {modes.map((mode, i) => {
            const Icon = [LayoutGrid, List, Images][i];
            const label = t(
              (["viewCards", "viewList", "viewImages"] as const)[i],
            );
            return (
              <Button
                key={mode}
                aria-label={label}
                aria-pressed={mode === view}
                variant={mode === view ? "secondary" : "ghost"}
                onClick={() => changeView(mode)}
                className="min-h-11 min-w-11 px-3 aria-pressed:bg-background aria-pressed:shadow-sm"
              >
                <Icon aria-hidden />
                <span className="hidden sm:inline">{label}</span>
              </Button>
            );
          })}
        </div>
        <div className="ms-auto flex items-center gap-2">
          <Button
            type="button"
            className="size-11 shrink-0 p-0"
            variant="ghost"
            aria-label={sortLabel}
            title={sortLabel}
            data-dex-sort
            onClick={() => setDescending((value) => !value)}
          >
            <SortIcon aria-hidden />
          </Button>
          <PokemonMenu
            panelId="album-filters"
            compact
            heading={
              <>
                {applied ? (
                  <span className="rounded-full bg-primary px-2 text-xs text-primary-foreground">
                    {applied}
                  </span>
                ) : (
                  <SlidersHorizontal aria-hidden size={18} />
                )}
                <span className="truncate">{t("collectionFilters")}</span>
              </>
            }
            label={() =>
              t("collectionFilters") + (applied ? " · " + applied : "")
            }
          >
            {() => [
              <Input
                key="search"
                className="mb-2 min-h-11"
                type="search"
                value={query}
                aria-label={p("search")}
                placeholder={p("search")}
                onChange={(e) => search(e.target.value)}
              />,
              <div key="fields" className={s.filters}>
                {fields.map(({ key, label, options }) => (
                  <Fragment key={key}>
                    <div className="col-span-full min-w-0 space-y-1">
                      <div className="text-xs font-medium text-muted-foreground">
                        {label}
                      </div>
                      <Choice
                        label={label}
                        value={key === "form" ? form : filters[key]}
                        options={options}
                        onChange={(next) =>
                          set((current) => ({ ...current, [key]: next }))
                        }
                      />
                    </div>
                    {key === "generation" && (
                      <CardFilters
                        value={selected}
                        onApply={select}
                        count={(draft) => results(draft).visible.length}
                      />
                    )}
                  </Fragment>
                ))}
              </div>,
              <Button
                key="reset"
                className="mt-1 min-h-11 w-full"
                disabled={!applied}
                variant="ghost"
                onClick={() => {
                  search("");
                  set(emptyFilters);
                  select(none);
                }}
              >
                {p("resetFilters")}
              </Button>,
            ]}
          </PokemonMenu>
        </div>
      </div>
      {children}
      {visible.length ? (
        active &&
        (view === "images" ? (
          <Accordion
            type="multiple"
            defaultValue={series.map((item) => item.id)}
          >
            {orderedSeries.map((item) => {
              const i = Number(item.id) - 1;
              const group = visible.filter((c) => c.entry.generation === i + 1);
              if (!group.length) return null;
              const region = entries.filter(
                (entry) => entry.generation === i + 1,
              );
              const collected = region.filter((entry) =>
                owned.has(entry.id),
              ).length;
              return (
                <AccordionItem key={item.id} value={item.id}>
                  <AccordionTrigger className="min-h-11 items-center gap-2 hover:no-underline">
                    {generations[i]}
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {collected}/{region.filter((e) => !e.dexId).length}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <Grid images filterShiny cards={group} />
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        ) : (
          <Grid filterShiny list={view === "list"} cards={visible} />
        ))
      ) : (
        <p className="py-12 text-center text-muted-foreground">
          {applied || cards.length ? p("noResults") : t("empty")}
        </p>
      )}
    </div>
  );
}

const illustrationKey = "pokemon-illustration";
export default function PokemonApp({
  localOffers,
  trading,
  entries,
  animations,
}: {
  entries: PokemonEntry[];
  animations: number[];
  trading: boolean;
  localOffers: boolean;
}) {
  const byId = useMemo(
    () => new Map(entries.map((entry) => [entry.id, entry])),
    [entries],
  );
  const [style, setStyle] = useState("auto");
  const available = useMemo(
    () => new Set(style === "auto" ? animations : []),
    [style, animations],
  );
  function chooseStyle(next: string) {
    setStyle(next);
    try {
      localStorage.setItem(illustrationKey, next);
    } catch {
      /* Session only */
    }
  }
  const t = useTranslations("pokemonDemo");
  const [gift, setGift] = useState(false);
  const [saleOpen, setSaleOpen] = useState(false);
  const [notice, notify] = useState<{ message: string } | null>(null);
  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => notify(null), 3000);
    return () => window.clearTimeout(timeout);
  }, [notice]);
  const [buying, setBuying] = useState(false);
  const [run, setRun] = useState(0);
  const [quantity, setQuantity] = useState<0 | 1 | 10>(0);
  const [region, setRegion] = useState(0);
  const opened = useRef(false);
  const prepared = useRef<boolean | Promise<boolean>>(false);
  const playing = useRef(false);
  const [tab, change] = useState(0);
  const [album, setAlbum] = useState<Album | null>(null);
  const [now, tick] = useState(0);
  const [pull, setPull] = useState<Card[]>([]);
  const cloud = useRef<ReturnType<typeof cloudAlbum> | null>(null);
  const [session, setSession] = useState<ReturnType<typeof cloudAlbum> | null>(
    null,
  );
  const [market, setMarket] = useState<"browse" | "sell" | null>(null);
  const inbox = useInbox(
    session,
    tab === 2 || tab === 6,
    setAlbum,
    tab === 2 && !!market,
  );
  const singles = useRef(0);
  const [loginOpen, setLoginOpen] = useState(false);
  const [invite, setInvite] = useState(false);
  function recordSingle() {
    let count = singles.current;
    try {
      const saved = Number(localStorage.getItem(singlesKey));
      if (Number.isSafeInteger(saved)) count = Math.max(count, saved);
    } catch {
      /* Session only */
    }
    if (count >= 5) return;
    singles.current = count + 1;
    try {
      localStorage.setItem(singlesKey, String(singles.current));
    } catch {
      /* Session only */
    }
    if (singles.current === 5) setInvite(true);
  }
  const [accounts, enableAccounts] = useState(false);
  const [cloudError, reportError] = useState(false);
  const [volatile, warn] = useState(false);
  useEffect(() => {
    function syncStyle() {
      try {
        setStyle(
          localStorage.getItem(illustrationKey) === "static"
            ? "static"
            : "auto",
        );
      } catch {
        /* Storage unavailable */
      }
    }
    function syncPage() {
      const pages: Record<string, number> = {
        "#about": 7,
        "#odds": 5,
        "#settings": 4,
      };
      if (cloud.current) pages["#profile"] = 6;
      change((current) => pages[location.hash] ?? (current >= 4 ? 0 : current));
    }
    syncPage();
    window.addEventListener("hashchange", syncPage);
    syncStyle();
    function sync() {
      const time = Date.now();
      const saved = readAlbum();
      const current = saved ?? { since: time, spent: 0, counts: {} };
      if (!saved) warn(!save(current));
      setAlbum(current);
      tick(time);
    }
    function update(event: StorageEvent) {
      if (!cloud.current && event.key === storage) sync();
      if (event.key === illustrationKey) syncStyle();
    }
    let cancelled = false;
    async function init() {
      const localLogin =
        process.env.NODE_ENV === "development" &&
        location.origin === localCollectionOrigin;
      if (
        localLogin ||
        location.host === collectionHost ||
        (trading && process.env.NODE_ENV === "development")
      ) {
        try {
          const data = await loadCloud();
          if (cancelled) return;
          enableAccounts(
            localLogin || location.host === collectionHost || !!data.user,
          );
          if (new URLSearchParams(location.search).get("auth") === "error")
            reportError(true);
          if (data.user) {
            const current = data.album ??
              readAlbum() ?? { since: Date.now(), spent: 0, counts: {} };
            cloud.current = cloudAlbum(
              data.user,
              data.revision,
              () => reportError(true),
              data.managed,
              data.trades,
            );
            setAlbum(current);
            tick(Date.now());
            if (!data.album) cloud.current.save(current);
            setSession(cloud.current);
            syncPage();
            return;
          }
        } catch {
          if (cancelled) return;
          if (location.host === collectionHost) reportError(true);
        }
      }
      sync();
    }
    void init();
    const id = window.setInterval(() => tick(Date.now()), 1000);
    window.addEventListener("storage", update);
    return () => {
      cancelled = true;
      window.removeEventListener("hashchange", syncPage);
      clearInterval(id);
      window.removeEventListener("storage", update);
    };
  }, [trading]);
  function finish(destination: number) {
    setRun((i) => i + 1);
    setGift(false);
    setPull([]);
    setQuantity(0);
    opened.current = false;
    prepared.current = false;
    change(destination);
    window.scrollTo(0, 0);
  }
  const [started, start] = useState(false);
  if (!album || !started)
    return <Launch entries={entries} ready={!!album} done={start} />;
  const remaining = stock(album, now);
  const seconds = Math.ceil(
    (interval - ((now - album.since) % interval)) / 1000,
  );
  const cards: Card[] = Object.entries(album.counts)
    .flatMap(([key, copies]) => {
      const entry = byId.get(Math.abs(Number(key)));
      return entry && copies > 0
        ? [{ ...describe(entry), shiny: Number(key) < 0, copies }]
        : [];
    })
    .sort(
      (a, b) =>
        (a.entry.dexId ?? a.entry.id) - (b.entry.dexId ?? b.entry.id) ||
        a.entry.id - b.entry.id ||
        Number(a.shiny) - Number(b.shiny),
    );
  const duplicates = cards.filter((card) => (card.copies ?? 1) > 1);
  const owned = new Set(cards.map((card) => card.entry.id));
  const discovered = entries.filter(
    (entry) => !entry.dexId || owned.has(entry.id),
  );
  const progress = series.map(() => ({ owned: 0, total: 0 }));
  for (const entry of discovered) {
    const group = progress[entry.generation - 1];
    if (!entry.dexId) group.total++;
    if (owned.has(entry.id)) group.owned++;
  }
  function commit(next: Album) {
    if (cloud.current) cloud.current.save(next);
    else warn(!save(next));
    setAlbum(next);
    tick(Date.now());
  }
  function latestAlbum() {
    return cloud.current || volatile ? album! : (readAlbum() ?? album!);
  }
  async function serverPlay(
    kind: StoreAction | "pack",
    generation: number,
    count: 1 | 10,
  ) {
    const session = cloud.current;
    if (!session || playing.current) return false;
    playing.current = true;
    try {
      const data = await session.request<{
        revision: number;
        album: Album;
        cards: { id: number; shiny: boolean; fresh: boolean }[];
      }>("play", { kind, generation, quantity: count });
      if (!session.adopt(data.revision)) throw Error("revision");
      setAlbum(data.album);
      tick(Date.now());
      if (data.cards.length)
        setPull(
          data.cards.map(({ id, ...card }) => ({
            ...describe(byId.get(id)!),
            ...card,
          })),
        );
      return true;
    } catch {
      reportError(true);
      finish(0);
      return false;
    } finally {
      playing.current = false;
    }
  }
  async function sell(selection: Record<string, number>) {
    if (playing.current || buying) return false;
    playing.current = true;
    try {
      const account = cloud.current;
      if (account?.managed) {
        const result = await account.request<{
          revision: number;
          album: Album;
        }>("play", { kind: "duplicates", selection });
        if (!account.adopt(result.revision)) return false;
        setAlbum(result.album);
      } else {
        const next = sellDuplicates(entries, latestAlbum(), selection);
        if (!next) return false;
        commit(next);
      }
      return true;
    } catch {
      return false;
    } finally {
      playing.current = false;
    }
  }
  const coins = balance(album);
  async function buy(kind: StoreAction) {
    if (!localOffers && (kind === "gift" || kind === "god")) return;
    if (opened.current || buying) return;
    setBuying(true);
    notify(null);
    try {
      if (cloud.current?.managed) {
        if (!(await serverPlay(kind, region + 1, 1))) return;
      } else {
        const result = purchase(entries, region + 1, latestAlbum(), kind);
        if (!result) return;
        commit(result.album);
        if (result.cards.length) setPull(result.cards);
      }
      if (kind !== "gift" && kind !== "god") {
        notify({
          message:
            kind === "refill"
              ? t("addedCoins", { count: refillCoins })
              : kind === "single"
                ? t("addedOne")
                : t("addedPacks", { count: packCounts[kind] }),
        });
        return;
      }
      opened.current = true;
      setGift(true);
      setQuantity(1);
      setRun((i) => i + 1);
      change(0);
      window.scrollTo(0, 0);
    } finally {
      setBuying(false);
    }
  }
  const actions = (
    <div className={s.actions} data-recap-actions>
      {invite && (
        <LoginPrompt accounts={accounts} dismiss={() => setInvite(false)} />
      )}
      <Button className="min-h-11" onClick={() => finish(0)}>
        {t("doneOpening")}
      </Button>
    </div>
  );
  return (
    <Animations.Provider value={available}>
      <main
        className={s.app}
        data-opening={tab === 0 || undefined}
        data-full={quantity > 0 || undefined}
      >
        <header className={s.header}>
          <div className="flex items-center gap-3 tabular-nums">
            <span
              className="flex items-center gap-1 text-sm text-muted-foreground"
              title={t("recharge")}
            >
              <Timer size={15} aria-label={t("recharge")} />
              {String(Math.floor(seconds / 60)).padStart(2, "0")}:
              {String(seconds % 60).padStart(2, "0")}
            </span>
            <span
              data-stock
              className="flex items-center gap-2 rounded-full bg-muted px-3 py-2 font-semibold"
            >
              <Package size={18} aria-label={t("packs")} />
              {remaining}
            </span>
          </div>
          <AccountMenu
            login={() => setLoginOpen(true)}
            connected={!!session}
            byId={byId}
            avatar={inbox.box?.profile?.avatar}
            onProfile={
              session
                ? () => {
                    inbox.clear();
                    history.pushState(null, "", "#profile");
                    change(6);
                    window.scrollTo(0, 0);
                  }
                : undefined
            }
            logout={() => {
              void cloud.current?.logout().catch(() => reportError(true));
            }}
            onAbout={() => {
              history.pushState(null, "", "#about");
              change(7);
              window.scrollTo(0, 0);
            }}
            onOdds={() => {
              history.pushState(null, "", "#odds");
              change(5);
              window.scrollTo(0, 0);
            }}
            onSettings={() => {
              history.pushState(null, "", "#settings");
              change(4);
              window.scrollTo(0, 0);
            }}
          />
        </header>
        {loginOpen && (
          <LoginPrompt
            accounts={accounts}
            dismiss={() => setLoginOpen(false)}
          />
        )}
        {tab === 6 && session && (
          <ProfilePage controller={inbox} cards={cards} byId={byId} />
        )}
        {tab === 4 && (
          <Settings
            style={style}
            chooseStyle={chooseStyle}
            count={animations.length}
          />
        )}
        {tab === 7 && <AboutPage />}
        {tab === 5 && <OddsPage entries={entries} />}
        {cloudError && <p role="alert">{t("cloudError")}</p>}
        {volatile && <p role="alert">{t("volatile")}</p>}
        <section hidden={tab !== 0} className={s.opening} id="opening">
          <Booster
            key={run}
            cards={pull}
            game={{
              choose: (select) => (
                <div className={s.intro}>
                  <h1 className="text-center text-2xl font-semibold tracking-tight sm:text-3xl">
                    {t("chooseSeries")}
                  </h1>
                  <Carousel
                    progress={progress}
                    remaining={remaining}
                    index={region}
                    setIndex={setRegion}
                    choose={(item, count, bounds) => {
                      if (opened.current || playing.current) return;
                      const time = Date.now();
                      const latest = latestAlbum();
                      if (stock(latest, time) < count) {
                        setAlbum(latest);
                        tick(time);
                        return;
                      }
                      opened.current = true;
                      const generation = Number(item.id);
                      if (cloud.current?.managed) {
                        prepared.current = serverPlay(
                          "pack",
                          generation,
                          count,
                        );
                      } else {
                        const result = drawPacks(
                          entries,
                          generation,
                          latest,
                          count,
                        );
                        commit(result.album);
                        if (count === 1 && !cloud.current) recordSingle();
                        setPull(result.cards);
                        prepared.current = true;
                      }
                      setRegion(generation - 1);
                      setQuantity(count);
                      select(item, bounds);
                      window.scrollTo(0, 0);
                    }}
                  />
                  {!remaining && (
                    <p className="text-center text-sm">{t("recharge")}</p>
                  )}
                </div>
              ),
              open: () => prepared.current,
              progress: (index, count) => (
                <div className={s.steps} data-card-steps aria-hidden="true">
                  {Array.from({ length: count }, (_, i) => (
                    <span key={i} data-active={i <= index} />
                  ))}
                </div>
              ),
              keyboardOpen: (open) => (
                <button
                  type="button"
                  className="sr-only focus-visible:not-sr-only focus-visible:min-h-11"
                  onClick={open}
                >
                  {t("open")}
                </button>
              ),
              quantity: quantity || 1,
              gift: gift ? series[region] : undefined,
              actions,
              batch: (item, open) => (
                <Batch
                  open={open}
                  cards={pull}
                  series={item}
                  actions={actions}
                />
              ),
            }}
          />
        </section>
        <section hidden={tab !== 1} id="collection">
          <Collection.Provider value={cards}>
            <Library entries={discovered} cards={cards} active={tab === 1}>
              {tab === 1 && (
                <DuplicateSale
                  onSold={(amount) =>
                    notify({ message: t("soldExtras", { amount }) })
                  }
                  cards={duplicates}
                  open={saleOpen}
                  setOpen={setSaleOpen}
                  sell={sell}
                />
              )}
            </Library>
          </Collection.Provider>
          {tab === 1 && (
            <GooMenu
              onAction={(mode) => {
                if (mode === "duplicates") {
                  setSaleOpen(true);
                  return;
                }
                if (!session?.trades) {
                  setLoginOpen(true);
                  return;
                }
                inbox.clear();
                setMarket(mode);
                change(2);
                window.scrollTo(0, 0);
              }}
            />
          )}
        </section>
        {tab === 2 && (
          <section id="trade" className="space-y-5">
            <h1 className="text-2xl font-semibold">{t("trade")}</h1>
            {trading ? (
              session?.trades ? (
                <>
                  <div className="flex gap-2">
                    <Button
                      className="min-h-11 flex-1"
                      variant={market ? "secondary" : "default"}
                      aria-pressed={!market}
                      onClick={() => {
                        inbox.clear();
                        setMarket(null);
                      }}
                    >
                      {t("trading.friends")}
                    </Button>
                    <Button
                      className="min-h-11 flex-1"
                      variant={market ? "default" : "secondary"}
                      aria-pressed={!!market}
                      onClick={() => {
                        inbox.clear();
                        setMarket("browse");
                      }}
                    >
                      {t("market.title")}
                    </Button>
                  </div>
                  {market ? (
                    <Market
                      controller={inbox}
                      cards={cards}
                      byId={byId}
                      coins={coins}
                      startSelling={market === "sell"}
                      onClose={() => setMarket("browse")}
                    />
                  ) : (
                    <Trades controller={inbox} cards={cards} byId={byId} />
                  )}
                </>
              ) : (
                <div className="space-y-4 rounded-2xl border bg-card p-5">
                  <p>{t("trading.intro")}</p>
                  <Button
                    className="min-h-11"
                    onClick={() => setLoginOpen(true)}
                  >
                    {t("signIn")}
                  </Button>
                </div>
              )
            ) : (
              <>
                {" "}
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-medium">{t("spares")}</h2>
                  <span className="rounded-full bg-muted px-3 py-1 font-semibold tabular-nums">
                    {duplicates.reduce(
                      (n, card) => n + (card.copies ?? 1) - 1,
                      0,
                    )}
                  </span>
                </div>
                {duplicates.length ? (
                  <>
                    <p className="text-sm text-muted-foreground">
                      {t("reserve")}
                    </p>
                    <Collection.Provider value={cards}>
                      <Grid cards={duplicates} list reserveOne />
                    </Collection.Provider>
                  </>
                ) : (
                  <div className="space-y-4 rounded-xl border bg-card px-4 py-12 text-center">
                    <p className="text-muted-foreground">{t("noSpares")}</p>
                    <Button
                      className="min-h-11"
                      variant="secondary"
                      onClick={() => change(1)}
                    >
                      {t("seeCollection")}
                    </Button>
                  </div>
                )}
              </>
            )}
          </section>
        )}
        <section hidden={tab !== 3} id="store" aria-label={t("store")}>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-2xl font-semibold">{t("store")}</h1>
            <output
              className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-2 text-sm font-semibold tabular-nums"
              data-balance
            >
              <Coins aria-hidden size={18} />
              {coins} {coins === 1 ? "PokéCoin" : "PokéCoins"}
            </output>
          </div>
          <div className={s.offers}>
            <Button
              data-refill
              disabled={buying || !canClaim(album, now)}
              onClick={() => buy("refill")}
            >
              <Coins aria-hidden />
              <span>
                +{refillCoins} PokéCoins
                <small className="mt-1 block font-normal">
                  {t(canClaim(album, now) ? "freeCoins" : "claimed")}
                </small>
              </span>
            </Button>
            {bundles.map((kind) => (
              <Button
                key={kind}
                data-add-packs={packCounts[kind]}
                variant="secondary"
                disabled={buying || coins < prices[kind]}
                onClick={() => buy(kind)}
              >
                <PackagePlus aria-hidden />
                <span>
                  {kind === "single"
                    ? t("onePack")
                    : t("addPacks", { count: packCounts[kind] })}
                  <small className="mt-1 block font-normal">
                    {prices[kind]} PokéCoins
                  </small>
                </span>
              </Button>
            ))}
            {localOffers && (
              <>
                <Button
                  data-shiny-gift
                  variant="secondary"
                  disabled={buying || coins < prices.gift}
                  onClick={() => buy("gift")}
                >
                  <Sparkles aria-hidden />
                  <span>
                    {t("shinyGift")}
                    <small className="mt-1 block">
                      {prices.gift} PokéCoins
                    </small>
                    <small className="mt-1 block font-normal">
                      {t("regions." + series[region].name)} · {t("packSize")}
                    </small>
                  </span>
                </Button>
                <Button
                  data-god-gift
                  variant="secondary"
                  disabled={buying || coins < prices.god}
                  onClick={() => buy("god")}
                >
                  <Crown aria-hidden />
                  <span>
                    {t("godGift")}
                    <small className="mt-1 block">{prices.god} PokéCoins</small>
                    <small className="mt-1 block font-normal">
                      {t("regions." + series[region].name)} · {t("packSize")}
                    </small>
                  </span>
                </Button>
              </>
            )}
          </div>
        </section>
        <Navigation
          toast={notice?.message}
          alerts={inbox.count}
          active={tab}
          change={(i) => {
            notify(null);
            if (tab >= 4)
              history.replaceState(
                null,
                "",
                location.pathname + location.search,
              );
            change(i);
            window.scrollTo(0, 0);
          }}
        />
      </main>
    </Animations.Provider>
  );
}
