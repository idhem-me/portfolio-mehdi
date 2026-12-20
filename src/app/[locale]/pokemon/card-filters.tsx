"use client";
import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, ChevronDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
export const rarity = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legend",
  "ultra",
] as const;

export type Selections = { rarity: string[]; type: string[] };
export const none: Selections = { rarity: [], type: [] };

export function matchesRarity(
  ranks: string[],
  {
    entry,
    shiny,
    rank,
  }: { entry: { dexId?: number }; shiny: boolean; rank: number },
) {
  return (
    !ranks.length ||
    (shiny && ranks.includes("shiny")) ||
    (entry.dexId
      ? ranks.includes("secret")
      : !shiny && ranks.includes(rarity[rank]))
  );
}

export function CardFilters({
  value,
  onApply,
  count,
}: {
  value: Selections;
  onApply: (next: Selections) => void;
  count: (next: Selections) => number;
}) {
  const t = useTranslations("pokemonDemo"),
    p = useTranslations("pokemon");
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(value);
  const [first, prioritize] = useState<keyof Selections>("rarity");
  const fields = {
    rarity: {
      label: t("rarity"),
      all: t("allCards"),
      options: [...rarity, "secret", "shiny"].map((id) => ({
        id,
        label: t(id),
      })),
    },
    type: {
      label: p("type"),
      all: p("allTypes"),
      options: (p.raw("types") as string[]).map((label, i) => ({
        label,
        id: String(i + 1),
      })),
    },
  };
  const keys = ["rarity", "type"] as const;
  return (
    <>
      {keys.map((key) => {
        const field = fields[key];
        const selected = field.options.filter((o) => value[key].includes(o.id));
        const summary = selected.length
          ? selected[0].label +
            (selected.length > 1 ? " +" + (selected.length - 1) : "")
          : field.all;
        return (
          <div key={key} className="min-w-0 space-y-1">
            <div className="text-xs font-medium text-muted-foreground">
              {field.label}
            </div>
            <button
              type="button"
              className="flex min-h-11 w-full items-center justify-between gap-1 rounded-xl border border-input bg-background text-start text-sm font-medium hover:bg-muted"
              aria-haspopup="dialog"
              aria-label={
                field.label +
                " · " +
                (selected.map((o) => o.label).join(", ") || field.all)
              }
              data-choice={value[key].join(",")}
              onClick={(e) => {
                setDraft(value);
                prioritize(key);
                e.currentTarget.focus({ preventScroll: true });
                dialog.current?.showModal();
                dialog.current?.querySelector("section")?.scrollTo(0, 0);
              }}
            >
              <span>{summary}</span>
              <ChevronDown
                aria-hidden
                className="size-4 shrink-0 text-muted-foreground"
              />
            </button>
          </div>
        );
      })}
      <dialog
        ref={dialog}
        aria-label={t("collectionFilters")}
        className="fixed inset-0 m-auto h-dvh max-h-dvh w-full max-w-none overflow-hidden bg-background text-foreground backdrop:bg-background/70 backdrop:backdrop-blur-sm open:flex open:flex-col sm:h-auto sm:max-h-[90dvh] sm:max-w-lg sm:rounded-2xl sm:border sm:shadow-xl"
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div className="flex shrink-0 items-center justify-between border-b px-5 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <h2 className="text-xl font-semibold">{t("collectionFilters")}</h2>
          <Button
            variant="ghost"
            size="icon"
            className="size-11"
            aria-label={t("close")}
            onClick={() => dialog.current?.close()}
          >
            <X />
          </Button>
        </div>
        <section className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain p-5 sm:flex-auto">
          {[
            first,
            first === "rarity" ? ("type" as const) : ("rarity" as const),
          ].map((key) => (
            <fieldset key={key}>
              <legend className="mb-3 text-base font-semibold">
                {fields[key].label}
              </legend>
              <div className="flex flex-wrap gap-2">
                {fields[key].options.map(({ id, label }) => {
                  const checked = draft[key].includes(id);
                  return (
                    <Button
                      key={id}
                      type="button"
                      aria-pressed={checked}
                      variant={checked ? "default" : "outline"}
                      className="min-h-11 rounded-full px-3"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          [key]: checked
                            ? draft[key].filter((x) => x !== id)
                            : [...draft[key], id],
                        })
                      }
                    >
                      {checked && <Check aria-hidden />}
                      {label}
                    </Button>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </section>
        <div className="grid shrink-0 gap-1 border-t bg-card px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Button
            className="min-h-11"
            onClick={() => {
              onApply(draft);
              dialog.current?.close();
            }}
          >
            {t("seeResults")} · {count(draft)}
          </Button>
          <Button
            variant="ghost"
            className="min-h-11"
            onClick={() => setDraft(none)}
          >
            {p("resetFilters")}
          </Button>
        </div>
      </dialog>
    </>
  );
}
