"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Illustration,
  type Card,
} from "../(site)/playground/pokemon-collection/prototype";
import { keyFor, resalePrice } from "./album";

export function DuplicateSale({
  cards,
  open,
  setOpen,
  sell,
}: {
  cards: Card[];
  open: boolean;
  setOpen: (open: boolean) => void;
  sell: (selection: Record<string, number>) => Promise<boolean>;
}) {
  const t = useTranslations("pokemonDemo");
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [earned, setEarned] = useState(0);
  const rows = cards.map((card) => ({
    card,
    key: keyFor(card.entry.id, card.shiny),
    count: (card.copies ?? 1) - 1,
    price: resalePrice(card),
  }));
  const [review, setReview] = useState<typeof rows | null>(null);
  const chosen = review ?? rows.filter((row) => selected.includes(row.key));
  const gain = chosen.reduce((sum, row) => sum + row.count * row.price, 0);
  const all = chosen.length === rows.length;
  function close() {
    if (busy) return;
    setOpen(false);
    setSelected([]);
    setReview(null);
    setFailed(false);
    setEarned(0);
  }
  async function confirm() {
    if (!gain || busy) return;
    setBusy(true);
    const ok = await sell(
      Object.fromEntries(chosen.map((row) => [row.key, row.count])),
    );
    setBusy(false);
    if (!ok) {
      setFailed(true);
      return;
    }
    setSelected([]);
    setReview(null);
    setEarned(gain);
    setOpen(false);
  }
  return (
    <>
      {earned > 0 && (
        <p role="status" className="text-sm font-medium">
          {t("soldExtras", { amount: earned })}
        </p>
      )}
      <Dialog open={open} onOpenChange={close}>
        <DialogContent className="flex max-h-[90dvh] max-w-lg flex-col gap-3 p-4 sm:p-6">
          <DialogTitle className="text-xl font-semibold">
            {t(review ? "reviewExtras" : "sellExtras")}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {t(!rows.length ? "noSpares" : review ? "finalExtras" : "reserve")}
          </DialogDescription>
          {rows.length > 0 && (
            <>
              {!review && (
                <Button
                  variant="ghost"
                  className="min-h-11 self-start"
                  onClick={() =>
                    setSelected(all ? [] : rows.map((row) => row.key))
                  }
                >
                  {t(all ? "clearExtras" : "selectExtras")}
                </Button>
              )}
              <div className="min-h-0 space-y-2 overflow-y-auto overscroll-contain p-1">
                {(review ? chosen : rows).map(({ card, key, count, price }) => {
                  const checked = selected.includes(key);
                  const content = (
                    <>
                      <Illustration
                        entry={card.entry}
                        shiny={card.shiny}
                        small
                      />
                      <span className="min-w-0 flex-1 text-start font-medium">
                        {card.entry.name}
                        {card.shiny && " · " + t("shiny")}
                        <span className="block text-xs font-normal text-muted-foreground">
                          {count} × {price} PokéCoins
                        </span>
                      </span>
                      <span className="font-semibold tabular-nums">
                        +{count * price}
                      </span>
                    </>
                  );
                  const style =
                    "flex w-full items-center gap-2 rounded-xl border p-2 text-sm";
                  return review ? (
                    <div key={key} className={style}>
                      {content}
                    </div>
                  ) : (
                    <button
                      type="button"
                      key={key}
                      data-duplicate={key}
                      aria-pressed={checked}
                      className={
                        style +
                        " hover:bg-muted aria-pressed:border-primary aria-pressed:bg-secondary"
                      }
                      onClick={() =>
                        setSelected(
                          checked
                            ? selected.filter((k) => k !== key)
                            : [...selected, key],
                        )
                      }
                    >
                      {content}
                      <span className="size-5 rounded-full border border-current">
                        {checked && <Check size={18} aria-hidden />}
                      </span>
                    </button>
                  );
                })}
              </div>
              <output className="text-center text-lg font-semibold tabular-nums">
                +{gain} PokéCoins
              </output>
              {failed && <p role="alert">{t("saleError")}</p>}
              <Button
                disabled={!gain || busy || failed}
                className="min-h-11"
                onClick={() => (review ? confirm() : setReview(chosen))}
              >
                {t(review ? "confirmExtras" : "reviewExtras")}
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            disabled={busy}
            className="min-h-11"
            onClick={() =>
              review && !failed ? setReview(null) : close()
            }
          >
            {t(rows.length ? "trading.cancel" : "close")}
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
