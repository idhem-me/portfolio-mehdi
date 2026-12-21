"use client";
import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { Plus, ShoppingBag, Tag, Coins } from "lucide-react";
import { useTranslations } from "next-intl";
import s from "./goo-menu.module.css";

const actions = ["browse", "sell", "duplicates"] as const;
type Action = (typeof actions)[number];
const icons = { browse: ShoppingBag, sell: Tag, duplicates: Coins };
// Design Bookmark Goo Menu, with the arc turned towards the inside of the viewport.
const spring = (stiffness: number, damping: number) => ({
  type: "spring" as const,
  stiffness,
  damping,
});
const out = spring(230, 15),
  collapse = spring(520, 34),
  release = spring(300, 12),
  toastSpring = spring(260, 17);
const stagger = 0.045;
function useDrop(index: number, open: boolean, reduced: boolean) {
  const x = useMotionValue(0),
    y = useMotionValue(0),
    size = useMotionValue(0.5);
  const left = [-44, -14, 0][index],
    top = -66 * (index + 1);
  const opacity = useTransform(() =>
    Math.min(1, Math.max(0, (Math.hypot(x.get(), y.get()) - 18) / 40)),
  );
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const stretch = useTransform(() => {
    const vx = x.getVelocity(),
      vy = y.getVelocity();
    const ratio = 1 + Math.min(0.32, Math.hypot(vx, vy) / 2600);
    return `translate(${x.get()}px,${y.get()}px) rotate(${Math.atan2(vy, vx)}rad) scale(${size.get() * ratio},${size.get() / ratio})`;
  });
  useEffect(() => {
    const transition = reduced
      ? { duration: 0 }
      : {
          ...(open ? out : collapse),
          delay: (open ? index : (actions.length - 1 - index) * 0.66) * stagger,
        };
    const animations = [
      animate(x, open ? left : 0, transition),
      animate(y, open ? top : 0, transition),
      animate(
        size,
        open ? 1 : 0.5,
        reduced ? { duration: 0 } : open ? spring(300, 14) : spring(420, 30),
      ),
    ];
    return () => animations.forEach((a) => a.stop());
  }, [open, reduced, index, left, top, x, y, size]);
  function scale(to: number) {
    if (!reduced) animate(size, to, spring(500, 18));
  }
  function finish() {
    if (!drag.current) return;
    const moved = drag.current.moved;
    drag.current = null;
    if (moved) {
      animate(x, left, release);
      animate(y, top, release);
    }
    scale(1);
  }
  const suppress = useRef(false);
  return {
    x,
    y,
    size,
    stretch,
    opacity,
    suppress,
    events: {
      onPointerEnter: () => scale(1.14),
      onPointerLeave: () => {
        if (!drag.current) scale(1);
      },
      onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
        if (!e.isPrimary) return;
        suppress.current = false;
        drag.current = { x: e.clientX, y: e.clientY, moved: false };
        e.currentTarget.setPointerCapture(e.pointerId);
        scale(0.92);
      },
      onPointerMove: (e: PointerEvent<HTMLButtonElement>) => {
        const start = drag.current;
        if (!start || !e.isPrimary) return;
        const dx = e.clientX - start.x,
          dy = e.clientY - start.y,
          r = Math.hypot(dx, dy);
        if (!start.moved && r <= 4) return;
        if (!start.moved) scale(1.08);
        suppress.current = start.moved = true;
        if (reduced) return;
        const k = (70 * (1 - 1 / (1 + (r * 0.55) / 70))) / (r || 1);
        animate(x, left + dx * k, spring(900, 50));
        animate(y, top + dy * k, spring(900, 50));
      },
      onPointerUp: finish,
      onPointerCancel: finish,
      onLostPointerCapture: finish,
    },
  };
}

export function GooMenu({
  onAction,
  demo = false,
}: {
  onAction?: (action: Action) => void;
  demo?: boolean;
}) {
  const t = useTranslations("pokemonDemo.market");
  const id = "goo" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<Action | null>(null);
  const root = useRef<HTMLDivElement>(null),
    toggle = useRef<HTMLButtonElement>(null);
  const reduced = !!useReducedMotion();
  const drops = [
    useDrop(0, open, reduced),
    useDrop(1, open, reduced),
    useDrop(2, open, reduced),
  ];
  const timers = useRef<number[]>([]);
  const busy = useRef(false);
  const scale = useMotionValue(1);
  const width = useMotionValue(64);
  const text = useRef<HTMLSpanElement>(null);
  const game = useTranslations("pokemonDemo");
  const labels = {
    browse: t("buy"),
    sell: game("auctionCard"),
    duplicates: game("sellExtras"),
  };
  useEffect(
    () => () => {
      timers.current.forEach((id) => window.clearTimeout(id));
    },
    [],
  );
  useEffect(() => {
    const target = toast ? (text.current?.scrollWidth ?? 130) + 44 : 64;
    const animation = animate(
      width,
      target,
      reduced ? { duration: 0 } : toast ? toastSpring : spring(320, 22),
    );
    return () => animation.stop();
  }, [width, toast, reduced]);
  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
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
  function choose(action: Action) {
    if (busy.current) return;
    busy.current = true;
    const later = (ms: number, fn: () => void) =>
      timers.current.push(window.setTimeout(fn, reduced ? 0 : ms));
    later(80, () => setOpen(false));
    later(320, () => {
      setToast(action);
      toggle.current?.focus({ preventScroll: true });
    });
    later(680, () => {
      onAction?.(action);
      busy.current = false;
    });
    timers.current.push(
      window.setTimeout(() => setToast(null), reduced ? 2600 : 2920),
    );
  }
  const ToastIcon = toast ? icons[toast] : null;
  return (
    <div
      ref={root}
      className={s.root}
      data-goo-menu
      data-demo={demo || undefined}
    >
      <svg width="0" height="0" aria-hidden className="absolute">
        <defs>
          <filter
            id={id}
            x="-50%"
            y="-50%"
            width="200%"
            height="200%"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur
              in="SourceGraphic"
              stdDeviation="10"
              result="blur"
            />
            <feColorMatrix
              in="blur"
              type="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10"
              result="merged"
            />
            <feComposite in="SourceGraphic" in2="merged" operator="atop" />
          </filter>
        </defs>
      </svg>
      <div className={s.liquid} aria-hidden style={{ filter: `url(#${id})` }}>
        {drops.map((drop, i) => (
          <motion.span
            key={actions[i]}
            className={s.drop}
            style={{ transform: drop.stretch }}
          />
        ))}
        <motion.span className={s.main} style={{ width, scale }} />
      </div>
      <motion.button
        ref={toggle}
        type="button"
        className={s.main}
        style={{ width, scale }}
        aria-expanded={open}
        aria-label={t("title")}
        onClick={() => {
          if (busy.current) return;
          timers.current.forEach((id) => window.clearTimeout(id));
          timers.current = [];
          setToast(null);
          setOpen(!open);
          if (!reduced)
            animate(scale, 1, {
              ...spring(520, 16),
              velocity: open ? -1.6 : -3,
            });
        }}
      >
        <motion.span
          className="absolute"
          animate={{ rotate: open ? 135 : 0, opacity: toast ? 0 : 1 }}
          transition={reduced ? { duration: 0 } : spring(320, 20)}
        >
          <Plus size={24} />
        </motion.span>
        <span ref={text} className={s.message} aria-live="polite">
          {ToastIcon && <ToastIcon size={18} />}
          {toast && labels[toast]}
        </span>
      </motion.button>
      {actions.map((action, i) => {
        const drop = drops[i],
          Icon = icons[action];
        return (
          <motion.button
            key={action}
            type="button"
            className={s.drop}
            disabled={!open}
            aria-hidden={!open}
            style={{
              x: drop.x,
              y: drop.y,
              scale: drop.size,
              opacity: drop.opacity,
            }}
            {...drop.events}
            onClick={(e) => {
              if (e.detail && drop.suppress.current) return;
              choose(action);
            }}
          >
            <Icon size={20} />
            <span className={s.tip}>{labels[action]}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
