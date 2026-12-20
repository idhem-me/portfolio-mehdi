"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Copy, Share2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Avatar, type Catalogue } from "./player";
import { Preview, type Controller } from "./trades";
import type { Card } from "../(site)/playground/pokemon-collection/prototype";

type Props = { controller: Controller; cards: Card[]; byId: Catalogue };
function FriendCode({ code }: { code: string }) {
  const t = useTranslations("pokemonDemo");
  const [status, setStatus] = useState<"copied" | "error" | null>(null);
  async function share(native: boolean) {
    setStatus(null);
    try {
      if (native && navigator.share) {
        await navigator.share({ text: code });
        return;
      }
      await navigator.clipboard.writeText(code);
      setStatus("copied");
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        setStatus("error");
    }
  }
  return (
    <section className="space-y-3 rounded-2xl border bg-card p-4 text-card-foreground">
      <h2 className="font-medium">{t("trading.code")}</h2>
      <bdi
        dir="ltr"
        className="block select-all font-mono text-xl font-semibold tracking-wider"
      >
        {code.match(/.{4}/g)?.join(" ")}
      </bdi>
      <div className="flex flex-wrap gap-2">
        <Button
          className="min-h-11"
          variant="secondary"
          onClick={() => share(false)}
        >
          <Copy />
          {t("trading.copy")}
        </Button>
        <Button
          className="min-h-11"
          variant="outline"
          onClick={() => share(true)}
        >
          <Share2 />
          {t("profile.share")}
        </Button>
      </div>
      {status && <p role="status">{t("trading." + status)}</p>}
    </section>
  );
}

export function ProfilePage(props: Props) {
  const { box, run, error, clear } = props.controller;
  const [saved, success] = useState(false);
  const t = useTranslations("pokemonDemo");
  return (
    <section id="profile" className="mx-auto max-w-lg space-y-4">
      <h1 className="text-2xl font-semibold">{t("profile.title")}</h1>
      {box ? (
        <Editor
          {...props}
          saved={saved}
          success={success}
          key={JSON.stringify(box.profile)}
        />
      ) : error ? (
        <Button
          onClick={() => {
            clear();
            void run();
          }}
        >
          {t("trading.retry")}
        </Button>
      ) : (
        <div aria-busy className="h-48 animate-pulse rounded-2xl bg-muted" />
      )}
    </section>
  );
}

function Editor({
  cards,
  byId,
  controller,
  saved,
  success,
}: Props & { saved: boolean; success: (value: boolean) => void }) {
  const t = useTranslations("pokemonDemo"),
    p = useTranslations("pokemon");
  const { run, busy, error, clear, box } = controller;
  const profile = box?.profile;
  const [name, rename] = useState(profile?.name ?? "");
  const [avatar, choose] = useState<number | null>(profile?.avatar ?? null);
  const [open, show] = useState(false);
  const [query, search] = useState("");
  const valid =
    /^[\p{L}\p{M}\p{N} _.-]+$/u.test(name.trim()) && name.trim().length >= 2;
  const dirty =
    name.trim() !== (profile?.name ?? "") ||
    avatar !== (profile?.avatar ?? null);
  const matching = cards.filter(
    ({ entry }) =>
      entry.name.toLowerCase().includes(query.trim().toLowerCase()) ||
      String(entry.dexId ?? entry.id)
        .padStart(4, "0")
        .includes(query.trim()),
  );
  function select(id: number | null) {
    choose(id);
    clear();
    success(false);
    show(false);
  }
  return (
    <>
      <form
        className="space-y-4 rounded-2xl border bg-card p-4 text-card-foreground"
        aria-busy={busy}
        onSubmit={async (e) => {
          e.preventDefault();
          if (!valid || busy || !dirty) return;
          success(await run({ op: "profile", value: name.trim(), avatar }));
        }}
      >
        <div className="flex items-center gap-4">
          <Avatar large id={avatar} byId={byId} />
          <label className="min-w-0 flex-1 text-sm font-medium">
            {t("trading.nickname")}
            <Input
              className="mt-1 min-h-11"
              required
              minLength={2}
              maxLength={24}
              autoComplete="nickname"
              dir="auto"
              disabled={busy}
              value={name}
              onChange={(e) => {
                rename(e.target.value);
                clear();
                success(false);
              }}
            />
          </label>
        </div>
        {name && !valid && (
          <p className="text-sm text-destructive" role="alert">
            {t("profile.hint")}
          </p>
        )}
        <fieldset className="space-y-3" disabled={busy}>
          <legend className="font-medium">{t("profile.avatar")}</legend>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {avatar !== null && (
              <div className="w-28">
                <Preview id={avatar} byId={byId} />
              </div>
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Button
                type="button"
                className="min-h-11 h-auto whitespace-normal"
                variant="secondary"
                disabled={!cards.length}
                onClick={() => {
                  search("");
                  show(true);
                }}
              >
                {t(
                  !cards.length
                    ? "profile.empty"
                    : avatar
                      ? "profile.change"
                      : "profile.choose",
                )}
              </Button>
              {avatar !== null && (
                <Button
                  type="button"
                  className="min-h-11 h-auto whitespace-normal"
                  variant="ghost"
                  onClick={() => select(null)}
                >
                  {t("profile.remove")}
                </Button>
              )}
            </div>
          </div>
        </fieldset>
        <Button
          type="submit"
          className="min-h-11 w-full"
          disabled={!valid || busy || !dirty}
        >
          {t(busy ? "profile.saving" : "profile.save")}
        </Button>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {t("trading.error")}
          </p>
        )}
        {saved && <p role="status">{t("profile.saved")}</p>}
        <p className="text-sm text-muted-foreground">{t("profile.info")}</p>
      </form>
      {profile && <FriendCode code={profile.code} />}
      <Dialog open={open} onOpenChange={show}>
        <DialogContent
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            document.getElementById("close-avatar")?.focus();
          }}
          className="flex h-[94dvh] w-[calc(100%-1rem)] max-w-4xl flex-col gap-3 overflow-hidden p-3 sm:p-5"
        >
          <div className="flex shrink-0 items-center justify-between">
            <DialogTitle className="text-lg font-semibold">
              {t("profile.choose")}
            </DialogTitle>
            <Button
              id="close-avatar"
              variant="ghost"
              className="size-11"
              aria-label={t("trading.cancel")}
              onClick={() => show(false)}
            >
              <X />
            </Button>
          </div>
          <Input
            type="search"
            className="min-h-11"
            placeholder={p("search")}
            aria-label={p("search")}
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <div className="grid min-h-0 flex-1 auto-rows-max grid-cols-3 content-start gap-3 overflow-y-auto overscroll-contain p-1 min-[480px]:grid-cols-4 sm:grid-cols-5 md:grid-cols-6">
            {!matching.length && (
              <p role="status" className="col-span-full">
                {t("profile.empty")}
              </p>
            )}
            {matching.map((c) => {
              const id = c.shiny ? -c.entry.id : c.entry.id;
              return (
                <button
                  key={id}
                  type="button"
                  className="aspect-square min-h-11 min-w-0 rounded-xl hover:ring-2 hover:ring-ring focus-visible:ring-2 focus-visible:ring-ring aria-pressed:ring-2 aria-pressed:ring-primary aria-pressed:ring-offset-2 aria-pressed:ring-offset-background"
                  aria-label={
                    c.entry.name + (c.shiny ? " · " + t("shiny") : "")
                  }
                  aria-pressed={id === avatar}
                  onClick={() => select(id)}
                >
                  <Avatar tile id={id} byId={byId} />
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
