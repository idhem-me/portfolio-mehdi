"use client";
import { PokemonMenu } from "./pokemon-menu";
import { useEffect } from "react";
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
  return (
    <PokemonMenu
      heading={
        <>
          <span className={s.mark} aria-hidden />
          Pokémon
        </>
      }
      label={(open) => nav(open ? "closeMenu" : "openMenu")}
    >
      {(close) => [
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
            close();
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
            close();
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
            close();
            if (name) logout();
            else login();
          }}
        >
          {name ? <LogOut size={19} /> : <LogIn size={19} />}
          {t(name ? "signOut" : "signIn")}
        </button>,
      ]}
    </PokemonMenu>
  );
}
