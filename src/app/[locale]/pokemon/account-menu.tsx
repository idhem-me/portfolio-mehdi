"use client";
import { useEffect, useId, useRef, useState } from "react";
import {
  motion,
  animate,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { Switch } from "radix-ui";
import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";
import {
  ChartNoAxesColumn,
  Settings,
  UserRound,
  LogIn,
  LogOut,
  Moon,
} from "lucide-react";
import s from "./game.module.css";

function ThemeSwitch() {
  const t = useTranslations("pokemonDemo");
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  const reduced = useReducedMotion();
  const position = useMotionValue(dark ? 1 : 0);
  const stretch = useMotionValue(0);
  const width = useTransform(
    stretch,
    (v) => 26 + 10 * Math.min(1, Math.max(0, v)),
  );
  const x = useTransform(() => position.get() * (46 - width.get()));
  useEffect(() => {
    const move = animate(
      position,
      dark ? 1 : 0,
      reduced
        ? { duration: 0 }
        : { type: "spring", stiffness: 320, damping: 18 },
    );
    return () => move.stop();
  }, [dark, reduced, position]);
  return (
    <Switch.Root
      className={s.menuRow}
      checked={dark}
      onCheckedChange={(on) => {
        if (!reduced)
          animate(stretch, 0, {
            type: "spring",
            stiffness: 300,
            damping: 20,
            velocity: 60,
          });
        setTheme(on ? "dark" : "light");
      }}
    >
      <Moon aria-hidden size={19} />
      {t("darkMode")}
      <span className={s.trackSwitch} dir="ltr">
        <motion.span style={{ x, width }} />
      </span>
    </Switch.Root>
  );
}

export function AccountMenu({
  onSettings,
  onOdds,
  login,
  name,
  logout,
}: {
  onSettings: () => void;
  onOdds: () => void;
  login: () => void;
  name?: string;
  logout: () => void;
}) {
  const t = useTranslations("pokemonDemo"),
    nav = useTranslations("nav");
  const [open, setOpen] = useState(false);
  const id = useId();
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
      if (e.key === "Escape") {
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
    <div className={s.menuSlot}>
      <motion.div
        ref={root}
        className={s.menu}
        data-menu-open={open}
        initial={false}
        animate={{
          width: open ? 300 : 150,
          height: open ? "auto" : 52,
        }}
        transition={{ width: spring(320, 26), height: spring(240, 22) }}
      >
        <button
          ref={trigger}
          className={s.menuHead}
          aria-label={nav(open ? "closeMenu" : "openMenu")}
          aria-controls={id}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <span className={s.mark} aria-hidden />
          Pokémon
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
          {[
            ...(name
              ? [
                  <div key="account" className={s.menuRow}>
                    <UserRound size={19} />
                    <span className="truncate">{name}</span>
                  </div>,
                ]
              : []),
            <ThemeSwitch key="theme" />,
            <button
              key="settings"
              className={s.menuRow}
              onClick={() => {
                setOpen(false);
                onSettings();
              }}
            >
              <Settings size={19} />
              {t("settings")}
            </button>,
            <button
              key="odds"
              className={s.menuRow}
              onClick={() => {
                setOpen(false);
                onOdds();
              }}
            >
              <ChartNoAxesColumn size={19} className="shrink-0" aria-hidden />
              {t("odds.title")}
            </button>,
            <button
              key="session"
              className={s.menuRow}
              onClick={() => {
                setOpen(false);
                if (name) logout();
                else login();
              }}
            >
              {name ? <LogOut size={19} /> : <LogIn size={19} />}
              {t(name ? "signOut" : "signIn")}
            </button>,
          ].map((item, i, items) => (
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
