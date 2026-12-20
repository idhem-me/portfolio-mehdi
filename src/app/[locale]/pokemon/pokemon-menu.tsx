"use client";
import {
  useEffect,
  useRef,
  useId,
  useState,
  type ReactNode,
  type ReactElement,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import s from "./game.module.css";

export function PokemonMenu({
  heading,
  label,
  panelId,
  compact = false,
  children,
}: {
  heading: ReactNode;
  label?: (open: boolean) => string;
  panelId?: string;
  compact?: boolean;
  children: (close: () => void) => ReactElement[];
}) {
  const [open, setOpen] = useState(false);
  const generatedId = useId();
  const id = panelId ?? generatedId;
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();
  const spring = (stiffness: number, damping: number, delay = 0) =>
    reduced
      ? { duration: 0 }
      : { type: "spring" as const, stiffness, damping, delay };
  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape" && !root.current?.querySelector("dialog[open]")) {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <div className={s.menuSlot} data-compact={compact || undefined}>
      <motion.div
        ref={root}
        className={s.menu}
        data-menu-open={open}
        initial={false}
        animate={{
          width: open ? 300 : compact ? 136 : 150,
          height: open ? "auto" : 52,
        }}
        transition={{ width: spring(320, 26), height: spring(240, 22) }}
      >
        <button
          ref={trigger}
          className={s.menuHead}
          aria-label={label?.(open)}
          aria-controls={id}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {heading}
          <span className={s.lines} aria-hidden>
            {[-1, 1].map((n) => (
              <motion.i
                key={n}
                initial={false}
                animate={{ y: open ? 0 : n * 4, rotate: open ? n * 45 : 0 }}
                transition={spring(380, 24)}
              />
            ))}
          </span>
        </button>
        <div id={id} inert={!open} className={s.menuItems}>
          {children(() => setOpen(false)).map((item, i, items) => (
            <motion.div
              key={item.key}
              initial={false}
              animate={{ y: open ? 0 : 18, opacity: open ? 1 : 0 }}
              transition={spring(
                260,
                22,
                open ? 0.08 + i * 0.05 : (items.length - 1 - i) * 0.03,
              )}
            >
              {item}
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
