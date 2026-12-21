// Design Bookmark, Swipe Deck and Parallax Ticket. Four integration steps per frame.
function spring(x = 0) {
  return {
    x,
    v: 0,
    advance(target: number, k: number, c: number, dt: number) {
      if (!dt) {
        this.x = target;
        this.v = 0;
      }
      for (let i = 0; i < 4; i++) {
        this.v += ((k * (target - this.x) - c * this.v) * dt) / 4;
        this.x += (this.v * dt) / 4;
      }
      return this.x;
    },
  };
}
function loop(render: (dt: number) => boolean) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let id = 0,
    last = 0;
  function frame(now: number) {
    id = 0;
    const dt = reduced.matches
      ? 0
      : Math.max(0.001, Math.min((now - last) / 1000, 1 / 30));
    last = now;
    if (render(dt)) id = requestAnimationFrame(frame);
  }
  return {
    start() {
      if (!id) {
        last = performance.now();
        id = requestAnimationFrame(frame);
      }
    },
    stop() {
      cancelAnimationFrame(id);
    },
  };
}
function tiltFoil(host: HTMLElement, x: number, y: number) {
  const foil = host.querySelector<
    HTMLCanvasElement & { ontiltfoil?: (x: number, y: number) => void }
  >("canvas");
  foil?.ontiltfoil?.(x, y);
}

export function deck(root: HTMLElement, advance: () => void) {
  const cards = Array.from(root.children) as HTMLElement[];
  const top = cards[0],
    x = spring(),
    y = spring(),
    depth = cards.map((_, i) => spring(i));
  let pointer = -1,
    dragged = false,
    x0 = 0,
    y0 = 0,
    tx = 0,
    ty = 0,
    last = 0,
    vx = 0,
    vy = 0,
    sign = 1,
    flight = 0;
  const animation = loop((dt) => {
    const held = pointer !== -1;
    const k = flight ? 70 : held ? 900 : 280,
      c = flight ? 17 : held ? 50 : 16;
    const dx = x.advance(tx, k, c, dt),
      dy = y.advance(ty, k, c, dt);
    if (dt && !flight)
      tiltFoil(
        top,
        Math.max(-14, Math.min(14, dy / 6)),
        Math.max(-14, Math.min(14, dx / 8)),
      );
    const rise = flight ? 1 : Math.min(1, Math.abs(dx) / 176);
    cards.forEach((card, i) => {
      const d = Math.min(
        3,
        depth[i].advance(Math.max(0, i - rise), 260, 22, dt),
      );
      card.style.transform = i
        ? "scale(" + (1 - d * 0.055) + ")"
        : "translate(" +
          dx +
          "px," +
          dy +
          "px) rotate(" +
          dx * 0.065 * sign +
          "deg)";
    });
    if (flight && (!dt || performance.now() - flight >= 420)) {
      advance();
      return false;
    }
    return (
      !!flight ||
      (!!dt &&
        (held ||
          Math.abs(dx) + Math.abs(dy) + Math.abs(x.v) + Math.abs(y.v) > 0.01 ||
          depth.some((s, i) => Math.abs(s.x - i) > 0.001)))
    );
  });
  function eject(dir: number) {
    if (flight || pointer !== -1) return;
    top.dataset.interrupted = "";
    flight = performance.now();
    x.v = dir * Math.max(1500, Math.abs(vx));
    y.v = vy;
    tx = dir * Math.max(innerWidth / 2 + 360, Math.abs(x.x) + 420);
    ty = y.x + Math.max(-120, Math.min(120, vy * 0.2));
    animation.start();
  }
  top.onpointerdown = (e) => {
    if (flight || pointer !== -1 || e.button !== 0) return;
    top.dataset.interrupted = "";
    pointer = e.pointerId;
    dragged = false;
    top.setPointerCapture(pointer);
    sign =
      e.clientY > top.getBoundingClientRect().top + top.offsetHeight / 2
        ? -1
        : 1;
    x0 = e.clientX - x.x;
    y0 = e.clientY - y.x / 0.6;
    tx = x.x;
    ty = y.x;
    last = e.timeStamp;
    vx = vy = 0;
    animation.start();
  };
  top.onpointermove = (e) => {
    if (e.pointerId !== pointer) return;
    const dt = Math.max(1, e.timeStamp - last) / 1000;
    vx = (e.clientX - x0 - tx) / dt;
    vy = ((e.clientY - y0) * 0.6 - ty) / dt;
    tx = e.clientX - x0;
    ty = (e.clientY - y0) * 0.6;
    dragged ||= Math.hypot(tx, ty / 0.6) > 8;
    last = e.timeStamp;
    animation.start();
  };
  top.onpointerup = top.onpointercancel = (e: PointerEvent) => {
    if (e.pointerId !== pointer) return;
    pointer = -1;
    if (
      e.type === "pointerup" &&
      !dragged &&
      Math.hypot(e.clientX - x0, e.clientY - y0) <= 8
    ) {
      vx = vy = 0;
      eject(1);
      return;
    }
    if (e.timeStamp - last > 100) vx = vy = 0;
    if (
      e.type === "pointerup" &&
      (Math.abs(tx) > 110 || (Math.abs(vx) > 700 && vx * tx > 0))
    )
      eject(Math.sign(tx));
    else {
      tx = ty = 0;
      animation.start();
    }
  };
  animation.start();
  return {
    eject,
    dispose() {
      animation.stop();
      top.onpointerdown =
        top.onpointermove =
        top.onpointerup =
        top.onpointercancel =
          null;
    },
  };
}

export function ticket(el: HTMLElement, onTap?: () => void) {
  const panel = el.parentElement!;
  const back = el.nextElementSibling as HTMLElement | null;
  const rx = spring(),
    ry = spring(),
    flip = spring(),
    scale = spring(1);
  let nx = 0,
    ny = 0,
    pressed = false,
    moved = false,
    x = 0,
    y = 0;
  const animation = loop((dt) => {
    const a = rx.advance(-ny * 14, 220, 18, dt),
      b = ry.advance(nx * 14, 220, 18, dt);
    const target = back && el.getAttribute("aria-pressed") === "true" ? 180 : 0;
    const f = flip.advance(target, 170, 15, dt),
      s = scale.advance(pressed ? 0.97 : 1, 300, 18, dt);

    // Explicit face selection prevents WebKit compositing the mirrored back.
    if (back) {
      const reversed = (dt ? b + f : target) > 90;
      back.style.opacity = reversed ? "1" : "0";
      el.style.opacity = reversed ? "0" : "1";
    }
    panel.style.transform = dt
      ? "rotateX(" + a + "deg) rotateY(" + (b + f) + "deg) scale(" + s + ")"
      : "rotateY(" + target + "deg)";
    el.style.setProperty("--dx", (dt ? (b * 12) / 14 : 0) + "px");
    el.style.setProperty("--dy", (dt ? (-a * 12) / 14 : 0) + "px");
    if (target === 0) tiltFoil(el, dt ? -a : 0, dt ? b : 0);
    return !!dt && [rx, ry, flip, scale].some((v) => Math.abs(v.v) > 0.001);
  });
  const isControl = (target: EventTarget | null) =>
    target instanceof Element &&
    (!!target.closest("[data-seal]") ||
      (back?.contains(target) && !!target.closest("button")));
  panel.onpointerdown = (e) => {
    if (isControl(e.target)) return;
    pressed = true;
    moved = false;
    x = e.clientX;
    y = e.clientY;
    (e.target as Element).setPointerCapture(e.pointerId);
    animation.start();
  };
  panel.onpointermove = (e) => {
    if (isControl(e.target)) return;
    const r = panel.parentElement!.getBoundingClientRect();

    if (pressed && Math.hypot(e.clientX - x, e.clientY - y) > 7) moved = true;
    nx = Math.max(-1, Math.min(1, (2 * (e.clientX - r.left)) / r.width - 1));
    ny = Math.max(-1, Math.min(1, (2 * (e.clientY - r.top)) / r.height - 1));
    animation.start();
  };
  panel.onpointerleave =
    panel.onpointercancel =
    panel.onpointerup =
      () => {
        pressed = false;
        nx = ny = 0;
        animation.start();
      };
  if (back || onTap)
    panel.onclick = (e) => {
      if (isControl(e.target) || (e.detail && moved)) return;
      if (!back) return onTap?.();
      back.inert = el.getAttribute("aria-pressed") === "true";
      el.setAttribute(
        "aria-pressed",
        String(el.getAttribute("aria-pressed") !== "true"),
      );
      animation.start();
    };
  return () => {
    animation.stop();
    panel.onclick =
      panel.onpointerdown =
      panel.onpointermove =
      panel.onpointerup =
      panel.onpointercancel =
      panel.onpointerleave =
        null;
  };
}

// Fan Cards, Design Bookmark. The last discovery tops the folded stack.
export function fan(root: HTMLElement) {
  const cards = Array.from(
    root.querySelectorAll<HTMLButtonElement>("[data-hand-card]"),
  ).map((el) => ({ el, lift: spring(), scale: spring(1) }));
  const spread = spring();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const last = cards.length - 1;
  const center = last / 2;
  let selected = last,
    open = false,
    hovering = false;
  let timer: number | undefined;
  const animation = loop((dt) => {
    const amount = spread.advance(open ? 1 : 0, 220, 18, dt);
    const width = cards[0].el.offsetWidth;
    const gap = Math.min(
      78,
      Math.max(0, (root.clientWidth - 1.95 * width) / 4),
    );
    cards.forEach(({ el, lift, scale }, i) => {
      const hot = open && i === selected;
      const d = i - center;
      // Keep the top card upright while the four lower cards peek out.
      const offset = i === last ? 0 : (i - (last - 1) / 2) * (1 - amount);
      const x = d * amount * gap + offset * 7;
      const y =
        Math.abs(d) * amount * 12 + lift.advance(hot ? -22 : 0, 420, 20, dt);
      const r = d * amount * 12 + offset * 4;
      const sc = scale.advance(hot ? 1.06 : 1, 420, 22, dt);
      el.style.transform =
        "translate(" +
        x +
        "px," +
        y +
        "px) rotate(" +
        r +
        "deg) scale(" +
        sc +
        ")";
    });
    return (
      !!dt &&
      (Math.abs(spread.v) > 0.001 ||
        cards.some((c) => Math.abs(c.lift.v) + Math.abs(c.scale.v) > 0.001))
    );
  });
  function show(index: number, expanded = true) {
    selected = index;
    open = expanded;
    root.dataset.expanded = String(open);
    cards.forEach(({ el }, i) => {
      el.style.zIndex = String(cards.length - Math.abs(i - index));
      el.dataset.front = String(i === index);
      el.setAttribute("aria-pressed", String(i === index));
    });
    animation.start();
  }
  function fold() {
    clearTimeout(timer);
    hovering = false;
    show(last, false);
  }
  function select(index: number) {
    clearTimeout(timer);
    if (!open || selected !== index) show(index);
  }
  function preview(index: number) {
    show(index);
    timer = window.setTimeout(
      () => (index === last ? fold() : preview(index + 1)),
      index === last ? 1200 : 750,
    );
  }
  const events = new AbortController();
  const options = { signal: events.signal };
  // Layout changes can fire pointerenter under a stationary cursor.
  // Only react to actual movement over a card.
  root.addEventListener(
    "pointerleave",
    () => {
      if (hovering && !root.matches(":has(:focus-visible)")) fold();
      hovering = false;
    },
    options,
  );
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (open && !root.contains(event.target as Node)) fold();
    },
    options,
  );
  root.addEventListener(
    "focusout",
    (event) => {
      if (!hovering && !root.contains(event.relatedTarget as Node | null))
        fold();
    },
    options,
  );
  cards.forEach(({ el, lift }, i) => {
    el.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType === "touch") return;
        hovering = true;
        select(i);
      },
      options,
    );
    el.addEventListener("focus", () => select(i), options);
    el.addEventListener(
      "click",
      () => {
        lift.v = -260;
        select(i);
        animation.start();
      },
      options,
    );
  });
  const resize = new ResizeObserver(() => animation.start());
  resize.observe(root);
  if (reduced.matches) fold();
  else preview(0);
  return () => {
    events.abort();
    resize.disconnect();
    clearTimeout(timer);
    animation.stop();
  };
}
