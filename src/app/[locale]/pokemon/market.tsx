"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Coins, RefreshCw, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import type { PokemonEntry } from "@/features/pokemon/data";
import type { Card } from "../(site)/playground/pokemon-collection/prototype";
import { Preview, type Controller, type Lot } from "./trades";

const signed = (c: Card) => (c.shiny ? -c.entry.id : c.entry.id);
const minimum = (lot: Lot) => lot.price + Number(lot.contested);
function remaining(end: string, now: number) {
  const s = Math.max(0, Math.ceil((Date.parse(end) - now) / 1000));
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

export function Market({
  controller,
  cards,
  byId,
  coins,
  startSelling,
  onClose,
}: {
  controller: Controller;
  cards: Card[];
  byId: Map<number, PokemonEntry>;
  coins: number;
  startSelling: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("pokemonDemo.market"),
    friend = useTranslations("pokemonDemo.trading"),
    search = useTranslations("pokemon");
  const { box, run, error, busy, clear } = controller;
  const [now, tick] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const [query, filter] = useState(""),
    [mine, my] = useState(false),
    [missing, onlyMissing] = useState(false);
  const [selling, sell] = useState(startSelling),
    [picked, pick] = useState<number>(),
    [find, lookup] = useState("");
  const [price, setPrice] = useState(""),
    [consent, agree] = useState("");
  // Keep the exact price shown on opening. A competing bid requires a fresh confirmation.
  const [bid, review] = useState<Lot>();
  const owned = cards.find((c) => signed(c) === picked);
  const risk =
    (owned?.copies ?? 0) > 1
      ? "copy"
      : picked && cards.some((c) => signed(c) === -picked)
        ? "variant"
        : "last";
  const token = String(picked) + risk;
  const cost = bid ? minimum(bid) : 0;
  const lots = box?.lots ?? [];
  const matches = (id: number, q: string) =>
    byId
      .get(Math.abs(id))
      ?.name.toLocaleLowerCase()
      .includes(q.trim().toLocaleLowerCase()) ||
    String(Math.abs(id)).includes(q.trim().replace(/^#/, ""));
  const visible = lots.filter(
    (l) =>
      (mine ? l.mine || l.participated : !l.settled) &&
      matches(l.card, query) &&
      (!missing || (!l.mine && !cards.some((c) => signed(c) === l.card))),
  );
  const stale =
    bid &&
    (Date.parse(bid.expires) <= now ||
      !lots.some(
        (l) =>
          l.id === bid.id && minimum(l) === cost && !l.leading && !l.settled,
      ));
  function close() {
    sell(false);
    review(undefined);
    pick(undefined);
    lookup("");
    agree("");
    setPrice("");
    onClose();
  }
  const problem = (error || stale) && (
    <p role="alert" className="text-sm text-destructive">
      {t("error")}
    </p>
  );
  const field = (q: string, set: (v: string) => void) => (
    <Input
      type="search"
      className="min-h-11"
      aria-label={search("search")}
      placeholder={search("search")}
      value={q}
      onChange={(e) => set(e.target.value)}
    />
  );
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-sm font-semibold tabular-nums">
          <Coins size={18} aria-hidden />
          {coins} PokéCoins
        </span>
        <Button
          className="min-h-11"
          disabled={
            busy ||
            !cards.length ||
            lots.filter((l) => l.mine && !l.settled).length >= 10
          }
          onClick={() => {
            clear();
            sell(true);
          }}
        >
          <Plus aria-hidden />
          {t("sell")}
        </Button>
      </div>
      {field(query, filter)}
      <div className="flex flex-wrap gap-2">
        <Button
          className="min-h-11"
          variant={mine ? "default" : "secondary"}
          aria-pressed={mine}
          onClick={() => my(!mine)}
        >
          {t("mine")}
        </Button>
        <Button
          className="min-h-11"
          variant={missing ? "default" : "secondary"}
          aria-pressed={missing}
          onClick={() => onlyMissing(!missing)}
        >
          {t("missing")}
        </Button>
        <Button
          className="ms-auto size-11"
          variant="ghost"
          aria-label={friend("retry")}
          disabled={busy}
          onClick={() => {
            clear();
            void run();
          }}
        >
          <RefreshCw aria-hidden />
        </Button>
      </div>
      {!selling && !bid && problem}
      {!box?.lots && !error ? (
        <div aria-busy className="h-28 animate-pulse rounded-xl bg-muted" />
      ) : !visible.length ? (
        <p className="rounded-2xl border p-6 text-center text-sm text-muted-foreground">
          {t("empty")}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {visible.map((l) => {
            const expired = Date.parse(l.expires) <= now;
            const state = l.settled
              ? l.mine
                ? l.contested
                  ? "sold"
                  : "returned"
                : l.leading
                  ? "won"
                  : "lost"
              : l.mine
                ? "sale"
                : l.leading
                  ? "leading"
                  : l.participated
                    ? "outbid"
                    : null;
            return (
              <article
                data-lot
                key={l.id}
                className="flex min-w-0 flex-col gap-2 rounded-2xl border bg-card p-3 text-center text-card-foreground"
              >
                <div className="flex flex-wrap items-center justify-between gap-1 text-sm tabular-nums">
                  {" "}
                  <div className="flex items-center justify-center gap-1 font-semibold tabular-nums">
                    <Coins size={16} aria-hidden />
                    {l.price}
                  </div>
                  {!l.settled && (
                    <time
                      dir="ltr"
                      dateTime={l.expires}
                      className="text-xs tabular-nums text-muted-foreground"
                    >
                      {remaining(l.expires, now)}
                    </time>
                  )}
                </div>{" "}
                <Preview
                  id={l.card}
                  byId={byId}
                  title={byId.get(Math.abs(l.card))!.name}
                />
                {state && (
                  <span className="text-sm font-medium">{t(state)}</span>
                )}
                {!l.mine && !l.leading && !expired && !l.settled && (
                  <Button
                    className="mt-auto min-h-11 w-full whitespace-normal px-1"
                    disabled={busy}
                    onClick={() => {
                      clear();
                      review(l);
                    }}
                  >
                    {t("bid")} · {minimum(l)}
                  </Button>
                )}
              </article>
            );
          })}
        </div>
      )}
      <Dialog
        open={selling || !!bid}
        onOpenChange={(v) => {
          if (!v && !busy) close();
        }}
      >
        <DialogContent className="max-h-[88dvh] space-y-3 overflow-y-auto">
          <DialogTitle>{t(selling ? "sell" : "bid")}</DialogTitle>
          <DialogDescription>
            {selling ? t("rules") : t("reserve", { n: cost })}
          </DialogDescription>
          {problem}
          {selling ? (
            picked === undefined ? (
              <>
                {field(find, lookup)}
                <div className="grid max-h-[50dvh] grid-cols-2 gap-2 overflow-auto">
                  {cards
                    .filter((c) => matches(c.entry.id, find))
                    .map((c) => (
                      <button
                        type="button"
                        className="rounded-xl border p-2 hover:bg-muted"
                        key={signed(c)}
                        onClick={() => pick(signed(c))}
                      >
                        <Preview
                          id={signed(c)}
                          byId={byId}
                          title={c.entry.name}
                        />
                      </button>
                    ))}
                </div>
              </>
            ) : (
              <>
                <Preview
                  id={picked}
                  title={byId.get(Math.abs(picked))!.name}
                  byId={byId}
                />
                <label className="block text-sm">
                  {t("price")} · PokéCoins
                  <Input
                    className="mt-1 min-h-11"
                    type="number"
                    min={1}
                    max={1000000}
                    inputMode="numeric"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                  />
                </label>
                {risk !== "copy" && (
                  <label className="flex min-h-11 items-center gap-3 rounded-xl bg-muted p-3 text-sm">
                    <input
                      type="checkbox"
                      className="size-5 shrink-0"
                      checked={consent === token}
                      onChange={(e) => agree(e.target.checked ? token : "")}
                    />
                    {friend("consent")}
                  </label>
                )}
                <Button
                  className="min-h-11 w-full"
                  disabled={
                    busy ||
                    !owned ||
                    !Number.isInteger(+price) ||
                    +price < 1 ||
                    +price > 1000000 ||
                    (risk !== "copy" && consent !== token)
                  }
                  onClick={async () => {
                    if (
                      await run({
                        op: "sell",
                        amount: +price,
                        card: picked,
                        ack: risk,
                      })
                    ) {
                      my(true);
                      onlyMissing(false);
                      filter("");
                      close();
                    }
                  }}
                >
                  {t("publish")}
                </Button>
              </>
            )
          ) : (
            bid && (
              <>
                <Preview
                  id={bid.card}
                  title={byId.get(Math.abs(bid.card))!.name}
                  byId={byId}
                />
                <p className="text-center text-sm">
                  {coins < cost
                    ? t("insufficient")
                    : t("after", { n: coins - cost })}
                </p>
                <Button
                  className="min-h-11 w-full"
                  disabled={busy || coins < cost || !!stale}
                  onClick={async () => {
                    if (await run({ op: "bid", ref: bid.id, amount: cost }))
                      close();
                  }}
                >
                  {t("bid")} · {cost} PokéCoins
                </Button>
              </>
            )
          )}
          <Button
            variant="secondary"
            className="min-h-11 w-full"
            disabled={busy}
            onClick={close}
          >
            {friend("cancel")}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
