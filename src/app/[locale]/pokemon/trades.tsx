"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRightLeft,
  Copy,
  RefreshCw,
  TriangleAlert,
  Users,
  History,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { PokemonEntry } from "@/features/pokemon/data";
import {
  Face,
  rarity,
  type Card,
} from "../(site)/playground/pokemon-collection/prototype";
import { describe, type Album } from "./album";
import type { cloudAlbum } from "./cloud";

import { Player, type Identity } from "./player";

type Session = ReturnType<typeof cloudAlbum>;
type Link = {
  avatar: number | null;
  id: string;
  name: string;
  status: "friends" | "received" | "sent" | "blocked";
};
type Offer = {
  avatar: number | null;
  id: string;
  link: string;
  mine: boolean;
  name: string;
  offered: number;
  requested: number | null;
  expires: string;
  updated: string;
  status:
    | "offered"
    | "answered"
    | "cancelled"
    | "completed"
    | "unavailable"
    | "expired"
    | "declined";
};
export type Lot = Identity & {
  id: string;
  card: number;
  price: number;
  expires: string;
  mine: boolean;
  leading: boolean;
  participated: boolean;
  contested: boolean;
  settled: boolean;
};
type Inbox = {
  lots?: Lot[];
  ok: boolean;
  profile: { name: string; code: string; avatar: number | null } | null;
  links: Link[];
  offers: Offer[];
  album: Album;
  revision: number;
};
type Review = {
  op: "answer" | "offer" | "confirm";
  ref: string;
  name: string;
  incoming?: number;
  outgoing?: number;
};
const active = (o: Offer) => o.status === "offered" || o.status === "answered";
const needsMe = (o: Offer) =>
  o.mine ? o.status === "answered" : o.status === "offered";
const panel = "rounded-2xl border bg-card p-4 text-card-foreground space-y-3";
const keyOf = (c: Card) => (c.shiny ? -c.entry.id : c.entry.id);

export function useInbox(
  session: Session | null,
  visible: boolean,
  update: (value: Album) => void,
  market = false,
) {
  const [box, setBox] = useState<Inbox>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const sending = useRef(false);
  const sequence = useRef(0);
  const run = useCallback(
    async (
      payload: {
        op: string;
        ref?: string;
        value?: string;
        card?: number;
        ack?: string;
        amount?: number;
        avatar?: number | null;
      } = { op: market ? "market" : "inbox" },
    ) => {
      const write = payload.op !== "inbox" && payload.op !== "market";
      if (!session || sending.current) return false;
      const ticket = ++sequence.current;
      if (write) {
        sending.current = true;
        setBusy(true);
      }
      try {
        const next = await session.request<Inbox>(
          session.trades ? "trade" : "profile",
          payload,
        );
        if (ticket !== sequence.current || !session.adopt(next.revision))
          return false;
        update(next.album);
        setBox(next);
        if (write || !next.ok) setError(!next.ok);
        return next.ok;
      } catch {
        if (ticket === sequence.current) setError(true);
        return false;
      } finally {
        if (write) {
          sending.current = false;
          setBusy(false);
        }
      }
    },
    [session, update, market],
  );
  useEffect(() => {
    if (!session) return;
    function refresh() {
      if (!document.hidden) void run();
    }
    const start = setTimeout(refresh, 0);
    const id = setInterval(refresh, market ? 8000 : visible ? 20000 : 90000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      clearTimeout(start);
      clearInterval(id);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [run, session, visible, market]);
  const count =
    (box?.links.filter((l) => l.status === "received").length ?? 0) +
    (box?.offers.filter(needsMe).length ?? 0);
  return { box, run, busy, error, count, clear: () => setError(false) };
}
export type Controller = ReturnType<typeof useInbox>;
type Props = {
  cards: Card[];
  byId: Map<number, PokemonEntry>;
  controller: Controller;
};

export function Preview({
  id,
  byId,
  title,
}: {
  id: number;
  byId: Props["byId"];
  title?: string;
}) {
  const labels = useTranslations("pokemonDemo");
  const entry = byId.get(Math.abs(id));
  const card = entry && describe(entry);
  return (
    <div className="min-w-0 space-y-1 text-center">
      <p
        className={
          title ? "text-xs font-medium text-muted-foreground" : "sr-only"
        }
      >
        {title ?? entry?.name}
        {card && " · " + labels(id < 0 ? "shiny" : rarity[card.rank])}
      </p>
      {card ? (
        <div className="relative mx-auto aspect-square max-w-36 [container-type:inline-size]">
          <Face {...card} shiny={id < 0} still />
        </div>
      ) : (
        <span>—</span>
      )}
    </div>
  );
}

function ReviewPanel({
  request,
  close,
  cards,
  byId,
  controller,
}: { request: Review; close: (done?: boolean) => void } & Props) {
  const t = useTranslations("pokemonDemo.trading"),
    labels = useTranslations("pokemonDemo"),
    search = useTranslations("pokemon");
  const [picked, pick] = useState(request.outgoing);
  const [query, filter] = useState("");
  const [consent, agree] = useState("");
  const { op, ref, incoming, name } = request;
  const owned = cards.find((c) => keyOf(c) === picked);
  const remaining = owned?.copies ?? 0;
  const risk =
    remaining > 1
      ? "copy"
      : picked &&
          (incoming === -picked || cards.some((c) => keyOf(c) === -picked))
        ? "variant"
        : "last";
  const token = String(picked) + risk;
  const warned = risk !== "copy";
  const target = incoming && byId.get(Math.abs(incoming));
  const required = target ? describe(target).rank : null;
  const compatible = (card: Card) =>
    !incoming ||
    (required !== null &&
      keyOf(card) !== incoming &&
      (incoming < 0 ? card.shiny : !card.shiny && card.rank === required));
  const options = cards.filter(
    (c) =>
      compatible(c) &&
      (c.entry.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()) ||
        String(c.entry.dexId ?? c.entry.id).includes(query.replace(/^#/, ""))),
  );
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v && !controller.busy) close();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[92dvh] space-y-3 overflow-y-auto p-4 sm:p-6"
      >
        <DialogTitle className="text-lg font-semibold">
          {t(op)} · <bdi>{name}</bdi>
        </DialogTitle>
        <div className="flex items-center justify-center gap-2">
          {picked && (
            <div className="flex-1">
              <Preview id={picked} title={t("give")} byId={byId} />
            </div>
          )}
          {incoming && picked && <ArrowRightLeft aria-hidden size={18} />}
          {incoming && (
            <div className="flex-1">
              <Preview id={incoming} title={t("get")} byId={byId} />
            </div>
          )}
        </div>
        {!picked ? (
          <>
            <p className="text-sm text-muted-foreground">{t("rule")}</p>
            <Input
              type="search"
              className="min-h-11"
              aria-label={search("search")}
              placeholder={search("search")}
              value={query}
              onChange={(e) => filter(e.target.value)}
            />
            <div className="max-h-[38dvh] divide-y overflow-auto">
              {!options.length && (
                <p className="text-muted-foreground">{t("noCards")}</p>
              )}
              {options.map((c) => (
                <button
                  type="button"
                  className="flex min-h-12 w-full items-center justify-between gap-2 rounded-lg px-2 text-start hover:bg-muted"
                  key={keyOf(c)}
                  onClick={() => {
                    pick(keyOf(c));
                    agree("");
                  }}
                >
                  <span>
                    {c.entry.name} ·{" "}
                    {c.shiny ? "✦ " + labels("shiny") : labels(rarity[c.rank])}
                  </span>
                  <bdi className="text-sm text-muted-foreground">
                    ×{c.copies}
                  </bdi>
                </button>
              ))}
            </div>
          </>
        ) : !owned ? (
          <p role="alert">{t("unavailable")}</p>
        ) : (
          <>
            {op !== "offer" && (
              <p className="text-sm text-muted-foreground">
                {t(op === "answer" ? "review" : "final")}
              </p>
            )}
            {warned && (
              <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-sm">
                <p role="alert" className="flex gap-2">
                  <TriangleAlert
                    className="shrink-0 text-destructive"
                    size={18}
                    aria-hidden
                  />
                  {t(risk, {
                    card:
                      owned.entry.name +
                      " (" +
                      labels(owned.shiny ? "shiny" : "normal") +
                      ")",
                  })}
                </p>
                <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 font-medium">
                  <input
                    type="checkbox"
                    className="size-5 shrink-0 accent-primary"
                    checked={consent === token}
                    onChange={(e) => agree(e.target.checked ? token : "")}
                  />
                  {t("consent")}
                </label>
              </div>
            )}
            <Button
              className="min-h-11 w-full"
              disabled={
                controller.busy ||
                (warned && consent !== token) ||
                !compatible(owned)
              }
              onClick={async () => {
                const done = await controller.run({
                  op,
                  ref,
                  card: picked,
                  ack: risk,
                });
                close(done);
              }}
            >
              {t(
                op === "offer" ? "send" : op === "answer" ? "agree" : "confirm",
              )}
            </Button>
          </>
        )}
        <Button
          className="min-h-11 w-full"
          variant="secondary"
          disabled={controller.busy}
          onClick={() => close()}
        >
          {t("cancel")}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

export function Trades(props: Props) {
  const { controller, byId } = props;
  const { box, run, busy, error } = controller;
  const t = useTranslations("pokemonDemo.trading");
  const marketLabels = useTranslations("pokemonDemo.market");
  const locale = useLocale();
  const [value, setValue] = useState("");
  const [tab, select] = useState<"friends" | "offers" | "history">("friends");
  const [review, show] = useState<Review>();
  const [copied, copy] = useState(false);
  const [confirm, ask] = useState<{
    op: "rotate" | "remove" | "block";
    ref?: string;
    name: string;
  }>();
  const code = box?.profile?.code;
  const pending = box?.offers.filter(active) ?? [];
  const rows =
    box?.offers.filter((o) => (tab === "history" ? !active(o) : active(o))) ??
    [];
  const date = (v: string) =>
    new Intl.DateTimeFormat(locale, {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(v));
  return (
    <div className="space-y-4">
      {error && (
        <div role="alert" className={panel}>
          <p>{t("error")}</p>
          <Button
            variant="secondary"
            className="min-h-11"
            onClick={async () => {
              if (await run()) controller.clear();
            }}
          >
            {t("retry")}
          </Button>
        </div>
      )}
      {!box ? (
        <div aria-busy className="h-28 animate-pulse rounded-2xl bg-muted" />
      ) : !box.profile ? (
        <form
          className={panel}
          onSubmit={async (e) => {
            e.preventDefault();
            if (await run({ op: "join", value })) setValue("");
          }}
        >
          <p>{t("intro")}</p>
          <label className="block text-sm">
            {t("nickname")}
            <Input
              className="mt-2 min-h-11"
              required
              minLength={2}
              maxLength={24}
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </label>
          <Button type="submit" disabled={busy} className="min-h-11 w-full">
            {t("join")}
          </Button>
        </form>
      ) : (
        <>
          <div className="flex gap-1 rounded-xl bg-muted p-1">
            {(["friends", "offers", "history"] as const).map((id, i) => {
              const Icon = [Users, ArrowRightLeft, History][i];
              const count =
                id === "offers"
                  ? pending.length
                  : id === "friends"
                    ? box.links.filter((l) => l.status === "received").length
                    : 0;
              return (
                <button
                  key={id}
                  aria-pressed={tab === id}
                  className="flex min-h-11 flex-1 flex-wrap items-center justify-center gap-1 rounded-lg px-1 text-sm font-medium aria-pressed:bg-background aria-pressed:shadow-sm"
                  onClick={() => select(id)}
                >
                  <Icon size={16} aria-hidden />
                  {id === "friends" ? marketLabels("contacts") : t(id)}
                  {count > 0 && (
                    <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {tab === "friends" ? (
            <>
              <div className={panel}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {t("code")} · <bdi>{box.profile.name}</bdi>
                    </p>
                    <bdi
                      dir="ltr"
                      className="select-all font-mono text-lg font-semibold tracking-wide"
                    >
                      {code?.match(/.{4}/g)?.join(" ")}
                    </bdi>
                  </div>
                  <div className="flex">
                    <Button
                      className="size-11"
                      variant="ghost"
                      aria-label={t("copy")}
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(code!);
                          copy(true);
                        } catch {
                          copy(false);
                        }
                      }}
                    >
                      <Copy />
                    </Button>
                    <Button
                      className="size-11"
                      variant="ghost"
                      aria-label={t("rotate")}
                      onClick={() =>
                        ask({ op: "rotate", name: box.profile!.name })
                      }
                    >
                      <RefreshCw />
                    </Button>
                  </div>
                </div>
                {copied && (
                  <p role="status" className="text-sm">
                    {t("copied")}
                  </p>
                )}
                <form
                  className="flex gap-2"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (await run({ op: "invite", value })) setValue("");
                  }}
                >
                  <Input
                    className="min-h-11 min-w-0"
                    dir="ltr"
                    placeholder={t("friendCode")}
                    aria-label={t("friendCode")}
                    value={value}
                    onChange={(e) =>
                      setValue(
                        e.target.value
                          .toUpperCase()
                          .replace(/[^A-F0-9]/g, "")
                          .slice(0, 12),
                      )
                    }
                  />
                  <Button
                    type="submit"
                    className="min-h-11"
                    disabled={busy || value.length !== 12}
                  >
                    {t("invite")}
                  </Button>
                </form>
              </div>
              {!box.links.length && (
                <p className="text-center text-muted-foreground">
                  {t("noFriends")}
                </p>
              )}
              {box.links.map(({ id: ref, name, avatar, status }) => (
                <div key={ref} className={panel}>
                  <p className="font-semibold">
                    <Player person={{ name, avatar }} byId={byId} />
                    {status !== "friends" && (
                      <span className="ms-2 text-sm font-normal text-muted-foreground">
                        {t(status)}
                      </span>
                    )}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {status === "received" && (
                      <Button
                        disabled={busy}
                        className="min-h-11"
                        onClick={() => run({ op: "accept", ref })}
                      >
                        {t("accept")}
                      </Button>
                    )}
                    {status === "friends" &&
                      (pending.some((o) => o.link === ref) ? (
                        <Button
                          className="min-h-11"
                          onClick={() => select("offers")}
                        >
                          {t("offers")}
                        </Button>
                      ) : (
                        <Button
                          className="min-h-11"
                          onClick={() => show({ op: "offer", name, ref })}
                        >
                          {t("offer")}
                        </Button>
                      ))}
                    {status === "blocked" ? (
                      <Button
                        disabled={busy}
                        className="min-h-11"
                        variant="secondary"
                        onClick={() => run({ op: "unblock", ref })}
                      >
                        {t("unblock")}
                      </Button>
                    ) : (
                      <>
                        <Button
                          disabled={busy}
                          className="min-h-11"
                          variant="ghost"
                          onClick={() =>
                            status === "friends"
                              ? ask({ op: "remove", ref, name })
                              : run({ op: "remove", ref })
                          }
                        >
                          {t(
                            status === "received"
                              ? "decline"
                              : status === "sent"
                                ? "cancel"
                                : "remove",
                          )}
                        </Button>
                        <Button
                          className="min-h-11"
                          variant="ghost"
                          onClick={() => ask({ op: "block", name, ref })}
                        >
                          {t("block")}
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </>
          ) : (
            <>
              {!rows.length && (
                <p className="py-8 text-center text-muted-foreground">
                  {t("empty")}
                </p>
              )}
              {rows.map((o) => {
                const outgoing = o.mine ? o.offered : o.requested;
                const incoming = o.mine ? o.requested : o.offered;
                return (
                  <div key={o.id} className={panel}>
                    <div className="flex flex-wrap justify-between gap-2">
                      <Player person={o} byId={byId} />
                      <span className="text-sm text-muted-foreground">
                        {active(o)
                          ? t("expires", { date: date(o.expires) })
                          : date(o.updated)}
                      </span>
                    </div>
                    <div className="flex items-center justify-center gap-3">
                      {outgoing && (
                        <div className="flex-1">
                          <Preview
                            id={outgoing}
                            title={t("give")}
                            byId={byId}
                          />
                        </div>
                      )}
                      {outgoing && incoming && <ArrowRightLeft size={18} />}
                      {incoming && (
                        <div className="flex-1">
                          <Preview id={incoming} title={t("get")} byId={byId} />
                        </div>
                      )}
                    </div>
                    {active(o) ? (
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {needsMe(o) ? (
                          <Button
                            className="min-h-11"
                            onClick={() =>
                              show({
                                op: o.mine ? "confirm" : "answer",
                                ref: o.id,
                                incoming: incoming!,
                                outgoing: outgoing ?? undefined,
                                name: o.name,
                              })
                            }
                          >
                            {t(o.mine ? "confirm" : "answer")}
                          </Button>
                        ) : (
                          <span className="text-sm text-muted-foreground">
                            {t("pending")}
                          </span>
                        )}
                        <Button
                          className="min-h-11"
                          disabled={busy}
                          variant="secondary"
                          onClick={() =>
                            run({
                              op: o.mine || o.requested ? "cancel" : "decline",
                              ref: o.id,
                            })
                          }
                        >
                          {t(o.mine || o.requested ? "cancel" : "decline")}
                        </Button>
                      </div>
                    ) : (
                      <p className="text-center text-sm font-medium">
                        {t(o.status)}
                      </p>
                    )}
                  </div>
                );
              })}
            </>
          )}
          {review && (
            <ReviewPanel
              {...props}
              request={review}
              close={(done) => {
                show(undefined);
                if (done)
                  select(review.op === "confirm" ? "history" : "offers");
              }}
            />
          )}
          {confirm && (
            <Dialog
              open
              onOpenChange={(v) => {
                if (!v) ask(undefined);
              }}
            >
              <DialogContent className="space-y-4" aria-describedby={undefined}>
                <DialogTitle className="font-semibold">
                  {t(confirm.op)} · <bdi>{confirm.name}</bdi>
                </DialogTitle>
                <p>{t(confirm.op === "rotate" ? "replace" : "end")}</p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    className="min-h-11"
                    variant="secondary"
                    onClick={() => ask(undefined)}
                  >
                    {t("cancel")}
                  </Button>
                  <Button
                    className="min-h-11"
                    disabled={busy}
                    onClick={async () => {
                      await run({ op: confirm.op, ref: confirm.ref });
                      copy(false);
                      ask(undefined);
                    }}
                  >
                    {t(confirm.op)}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </>
      )}
    </div>
  );
}
