"use client";
import { useRef } from "react";
import { Check, ChevronDown } from "lucide-react";
import { animate, useReducedMotion } from "motion/react";

export function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const reduced = useReducedMotion();
  const selected = options.find((o) => o.value === value)?.label;
  const field =
    "flex min-h-11 w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-input bg-background px-3 py-2 text-start text-sm font-medium hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <>
      <button
        type="button"
        className={field}
        data-choice={value}
        aria-label={label + " · " + selected}
        aria-haspopup="dialog"
        onClick={(e) => {
          const panel = dialog.current!;
          const from = e.currentTarget.getBoundingClientRect();
          e.currentTarget.focus({ preventScroll: true });
          panel.showModal();
          const active = panel.querySelector<HTMLElement>(
            '[aria-checked="true"]',
          );
          active?.focus({ preventScroll: true });
          active?.scrollIntoView({ block: "nearest" });
          const to = panel.getBoundingClientRect();
          if (!reduced) {
            panel
              .querySelector("svg")
              ?.animate(
                [
                  { transform: "rotate(-180deg)" },
                  { transform: "rotate(0deg)" },
                ],
                { duration: 280, easing: "ease-out" },
              );
            animate(
              panel,
              {
                x: [from.left + from.width / 2 - to.left - to.width / 2, 0],
                y: [from.top - to.top, 0],
                opacity: [0.5, 1],
              },
              { type: "spring", stiffness: 340, damping: 31 },
            );
          }
        }}
      >
        <span className="truncate">{selected}</span>
        <ChevronDown
          aria-hidden
          className="size-4 shrink-0 text-muted-foreground"
        />
      </button>
      <dialog
        ref={dialog}
        aria-label={label}
        className="fixed inset-0 m-auto w-sm max-w-[calc(100vw-2rem)] overflow-visible bg-transparent text-foreground backdrop:bg-background/90 backdrop:backdrop-blur-sm open:flex open:flex-col open:gap-2 open:max-h-[calc(100dvh-3rem)]"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <button
          type="button"
          className={field + " shrink-0 bg-popover shadow-sm"}
          onClick={() => dialog.current?.close()}
          aria-expanded="true"
        >
          {selected}
          <ChevronDown
            aria-hidden
            className="size-4 shrink-0 rotate-180 text-muted-foreground"
          />
        </button>
        <div
          role="radiogroup"
          aria-label={label}
          className="group overflow-y-auto overscroll-contain rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg"
          onKeyDown={(e) => {
            const keys = ["ArrowDown", "ArrowUp", "Home", "End"];
            if (!keys.includes(e.key)) return;
            e.preventDefault();
            const rows = Array.from(e.currentTarget.querySelectorAll("button"));
            const i = rows.indexOf(e.target as HTMLButtonElement);
            rows[
              e.key === "Home"
                ? 0
                : e.key === "End"
                  ? rows.length - 1
                  : (i + (e.key === "ArrowDown" ? 1 : -1) + rows.length) %
                    rows.length
            ].focus();
          }}
        >
          {options.map((o) => (
            <button
              type="button"
              key={o.value}
              role="radio"
              aria-checked={value === o.value}
              className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-sm hover:bg-muted group-[:not(:has(button:hover))]:focus:bg-muted focus-visible:outline-ring aria-checked:font-semibold"
              onClick={() => {
                dialog.current?.close();
                onChange(o.value);
              }}
            >
              {o.label}
              {value === o.value && (
                <Check aria-hidden className="size-4 shrink-0" />
              )}
            </button>
          ))}
        </div>
      </dialog>
    </>
  );
}
