"use client";
import { useLayoutEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { Pack, type Series } from "./pack";
import s from "./pack.module.css";

const wrap = (n: number, size: number) => ((n % size) + size) % size;

export function PackGrid({
  collection,
  pick,
  rows = 4,
  batch = false,
}: {
  rows?: number;
  batch?: boolean;
  collection: Series;
  pick: (bounds: DOMRect) => void;
}) {
  const columns = rows === 6 ? 8 : 5;
  const t = useTranslations("pokemonDemo");
  const viewport = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const grid = viewport.current!;
    const items = Array.from(grid.querySelectorAll("button"));
    let step = 0;
    // Recycle the same buttons around the viewport. Keep native touch inertia.
    function position() {
      const x = grid.scrollLeft,
        y = grid.scrollTop;
      const place = (
        slot: number,
        count: number,
        scroll: number,
        size: number,
      ) => {
        const period = step * count;
        const center = scroll + (size - step) / 2;
        return (
          center + wrap(slot * step - center + period / 2, period) - period / 2
        );
      };
      const w = grid.clientWidth,
        h = grid.clientHeight;
      items.forEach((button, i) => {
        const left = place(i % columns, columns, x, w);
        const top = place(Math.floor(i / columns), rows, y, h);
        button.style.transform = `translate3d(${left}px,${top}px,0)`;
      });
      // Shift by whole periods well before the physical scroll limits.
      if (x < 1000 || x > 5000)
        grid.scrollLeft +=
          Math.round((3000 - x) / (columns * step)) * columns * step;
      if (y < 1000 || y > 5000)
        grid.scrollTop += Math.round((3000 - y) / (rows * step)) * rows * step;
    }
    function resize() {
      if (!grid.clientWidth || !grid.clientHeight) return;
      step = Math.ceil(
        Math.max(
          grid.clientWidth /
            (grid.clientWidth < 480
              ? 2.35
              : Math.min(
                  columns - 1.25,
                  Math.max(3.65, grid.clientWidth / 205),
                )),
          grid.clientHeight / (rows - 1.2),
        ),
      );
      grid.style.setProperty("--step", step + "px");
      grid.scrollLeft =
        Math.round(3000 / (columns * step)) * columns * step -
        (grid.clientWidth - step) / 2;
      grid.scrollTop =
        Math.round(3000 / (rows * step)) * rows * step -
        (grid.clientHeight - step) / 2;
      position();
    }
    function navigate(event: KeyboardEvent) {
      const i = items.indexOf(event.target as HTMLButtonElement);
      if (
        i < 0 ||
        !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)
      )
        return;
      event.preventDefault();
      const dx =
        Number(event.key === "ArrowRight") - Number(event.key === "ArrowLeft");
      const dy =
        Number(event.key === "ArrowDown") - Number(event.key === "ArrowUp");
      const next =
        wrap(Math.floor(i / columns) + dy, rows) * columns +
        wrap((i % columns) + dx, columns);
      items[i].tabIndex = -1;
      items[next].tabIndex = 0;
      items[next].focus({ preventScroll: true });
      grid.scrollBy(dx * step, dy * step);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(grid);
    resize();
    grid.addEventListener("scroll", position);
    grid.addEventListener("keydown", navigate);
    return () => {
      observer.disconnect();
      grid.removeEventListener("scroll", position);
      grid.removeEventListener("keydown", navigate);
    };
  }, [rows, columns]);
  return (
    <div className="space-y-4 text-center">
      <div
        ref={viewport}
        className={s.picker}
        data-picker
        dir="ltr"
        role="group"
        aria-label={t("choose")}
      >
        <div className={s.plane}>
          {Array.from({ length: columns * rows }, (_, i) => (
            <button
              type="button"
              key={i}
              tabIndex={i === 0 ? 0 : -1}
              className={s.choice}
              aria-label={`${collection.id} ${t("regions." + collection.name)} · ${t("packSize")} · ${i + 1}/${columns * rows}`}
              onClick={(event) =>
                pick(
                  event.currentTarget.firstElementChild!.getBoundingClientRect(),
                )
              }
            >
              <Pack collection={collection} />
            </button>
          ))}
        </div>
      </div>
      <p className="text-sm">
        {t("choose")}
        {batch && <b className="ms-2">×10</b>}
      </p>
    </div>
  );
}
