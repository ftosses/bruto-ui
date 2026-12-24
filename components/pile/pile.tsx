"use client";

// Pile, from Bruto UI. https://brutoui.space
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  type MotionStyle,
  type MotionValue,
} from "motion/react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  type ReactNode,
  type ComponentPropsWithoutRef,
} from "react";
import "./pile.css";

export type PileItem = {
  /** Different for every card. */
  id: string;
  /** Read aloud and used by the controls. Say what the card shows. */
  label: string;
  /** Card width as a share of the stage's shorter side. Default 0.5. */
  size?: number;
  /** Width divided by height. Default 0.8. */
  ratio?: number;
  content: ReactNode;
};

export type PileProps = {
  items: PileItem[];
  /** Names the group for screen readers. */
  label: string;
  /** Sits under the cards: a title, a wordmark. */
  under?: ReactNode;
  /** Changes how the cards land. Same seed, same pile. */
  seed?: number;
  /** true: the cards fly off and leave what is under them. Any button brings them back. */
  cleared?: boolean;
  /** "throw": from below, spinning. "drop": from above the screen, one hit at a time. */
  entrance?: "throw" | "drop";
  /** Seconds to wait before the first card comes in. */
  wait?: number;
  /** false: hold the entrance, for instance until the photos have loaded. */
  ready?: boolean;
  /** Touch grabs a card in any direction. Only for pages that do not scroll. */
  free?: boolean;
  /** The piled cards drift a little, each at its own pace. Tidying up stops them. */
  float?: boolean;
  /** Pixels to keep clear at the top of the stage, for a header that sits on it. */
  head?: number;
  /** Pixels to keep clear at the bottom when the cards are in rows, for buttons that sit on the stage. */
  foot?: number;
} & Omit<ComponentPropsWithoutRef<"div">, "label" | "role" | "aria-label" | "children">;

type Body = {
  o: MotionValue<number>;
  x: MotionValue<number>;
  y: MotionValue<number>;
  r: MotionValue<number>;
  s: MotionValue<number>;
};
type Spot = { x: number; y: number; r: number; s: number };
type Stage = { w: number; h: number };
/** What it takes to place a card. The content does not count. */
type Shape = Pick<PileItem, "id" | "size" | "ratio">;

const LAND = { type: "spring", stiffness: 210, damping: 24, mass: 1 } as const;
const MOVE = { type: "spring", stiffness: 380, damping: 36 } as const;
const MAX_TILT = 16;

function random(seed: number) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** The same card always drifts the same way: 0 to 1, from its name. */
const pace = (id: string) => random([...id].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) % 1e6)();
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function cardBox(item: Shape, { w, h }: Stage) {
  const ratio = item.ratio ?? 0.8;
  let width = Math.min(w, h) * (item.size ?? 0.5);
  if (width / ratio > h * 0.82) width = h * 0.82 * ratio;
  return { width, height: width / ratio };
}

/** Uneven on purpose: cards walk around the middle, so none hides behind another completely. */
function pileSpots(items: Shape[], stage: Stage, seed: number): Spot[] {
  const rnd = random(seed);
  const turn = rnd() * Math.PI * 2;
  return items.map((_, i) => {
    const angle = turn + i * 2.39996;
    const reach = 0.45 + rnd() * 0.55;
    return {
      x: Math.cos(angle) * reach * stage.w * 0.27,
      y: Math.sin(angle) * reach * stage.h * 0.2,
      r: (rnd() * 2 - 1) * 13,
      s: 1,
    };
  });
}

/** Tries every column count and keeps the one that leaves the cards largest. */
function tidySpots(items: Shape[], stage: Stage): Spot[] {
  const gap = 16;
  const boxes = items.map((it) => cardBox(it, stage));
  let best = { fit: 0, cols: 1, cw: 0, ch: 0 };
  for (let cols = 1; cols <= items.length; cols++) {
    const rows = Math.ceil(items.length / cols);
    const cw = (stage.w - gap * (cols + 1)) / cols;
    const ch = (stage.h - gap * (rows + 1)) / rows;
    const fit = Math.min(...boxes.map((b) => Math.min(cw / b.width, ch / b.height)));
    if (fit > best.fit) best = { fit, cols, cw, ch };
  }
  const { cols, cw, ch } = best;
  const rows = Math.ceil(items.length / cols);
  return items.map((_, i) => {
    const row = Math.floor(i / cols);
    const inRow = row === rows - 1 ? items.length - row * cols : cols;
    return {
      x: ((i % cols) - (inRow - 1) / 2) * (cw + gap),
      y: (row - (rows - 1) / 2) * (ch + gap),
      r: 0,
      s: Math.min(1, cw / boxes[i].width, ch / boxes[i].height),
    };
  });
}

export function Pile({
  items,
  label,
  under,
  seed = 1,
  cleared = false,
  entrance = "throw",
  wait = 0,
  ready = true,
  free = false,
  head = 0,
  foot = 0,
  float = false,
  className,
  ...rest
}: PileProps) {
  const still = useReducedMotion() ?? false;
  const stageRef = useRef<HTMLUListElement>(null);
  const bodies = useRef(new Map<string, Body>());
  const spots = useRef(new Map<string, Spot>());
  const thrown = useRef(false);
  const busy = useRef(false);
  const [stage, setStage] = useState<Stage | null>(null);
  const [raised, setRaised] = useState(() => items.map((i) => i.id));
  const [tidy, setTidy] = useState(false);
  const [held, setHeld] = useState<string | null>(null);
  const [round, setRound] = useState(seed);
  const [said, setSaid] = useState("");
  const [away, setAway] = useState(cleared);
  // The cards go away or come back when `cleared` changes. The buttons can bring them back too.
  const [wasCleared, setWasCleared] = useState(cleared);
  if (cleared !== wasCleared) {
    setWasCleared(cleared);
    setAway(cleared);
  }

  // The same cards written inline again are the same pile, so nothing moves on each render.
  const plan = JSON.stringify(items.map(({ id, size, ratio }) => ({ id, size, ratio })));
  const cards = useMemo(() => JSON.parse(plan) as Shape[], [plan]);
  // From the bottom to the top. New cards go under the pile, and removed ones leave it.
  const ids = cards.map((c) => c.id);
  const order = [
    ...ids.filter((id) => !raised.includes(id)),
    ...raised.filter((id) => ids.includes(id)),
  ];
  const name = (id: string) => items.find((i) => i.id === id)?.label ?? "";

  const send = useCallback(
    (id: string, to: Partial<Spot>, how: object = MOVE) => {
      const b = bodies.current.get(id);
      if (!b) return;
      for (const k of ["x", "y", "r", "s"] as const) {
        const v = to[k];
        if (v === undefined) continue;
        if (still) {
          b[k].stop();
          b[k].set(v);
        } else animate(b[k], v, how);
      }
    },
    [still],
  );

  const raise = (id: string) =>
    setRaised((o) => (o[o.length - 1] === id ? o : [...o.filter((x) => x !== id), id]));

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const read = () =>
      setStage((p) => {
        const w = el.clientWidth;
        const h = el.clientHeight - head;
        return p && p.w === w && p.h === h ? p : { w, h };
      });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [head]);

  // Out of the screen the drift waits.
  useEffect(() => {
    if (!float) return;
    const el = stageRef.current!;
    const io = new IntersectionObserver(([e]) =>
      el.toggleAttribute("data-unseen", !e.isIntersecting),
    );
    io.observe(el);
    return () => io.disconnect();
  }, [float]);

  // Lay the cards out whenever the stage, the arrangement or the throw changes.
  const last = useRef({ round, tidy, away });
  useLayoutEffect(() => {
    if (!stage) return;
    const rows = () =>
      tidySpots(cards, { ...stage, h: stage.h - foot }).map((spot) => ({
        ...spot,
        y: spot.y - foot / 2,
      }));
    const next = tidy ? rows() : pileSpots(cards, stage, round);
    const rethrow = last.current.round !== round;
    const resized =
      thrown.current && !rethrow && last.current.tidy === tidy && last.current.away === away;
    last.current = { round, tidy, away };
    cards.forEach((it, i) => spots.current.set(it.id, next[i]));
    setHeld(null);

    if (thrown.current && !rethrow) {
      cards.forEach((it) => {
        const b = bodies.current.get(it.id);
        if (b) {
          b.o.stop();
          b.o.set(1);
        }
      });
    }
    if (away) {
      // Out from the middle, each one its own way, the top card first.
      const far = Math.hypot(stage.w, stage.h);
      cards.forEach((it, i) => {
        const b = bodies.current.get(it.id);
        if (!b) return;
        const angle =
          Math.hypot(b.x.get(), b.y.get()) > 8 ? Math.atan2(b.y.get(), b.x.get()) : i * 2.39996;
        send(
          it.id,
          { x: Math.cos(angle) * far, y: Math.sin(angle) * far, r: b.r.get() + (i % 2 ? 80 : -80) },
          { duration: 0.7, ease: [0.5, 0, 0.75, 0], delay: (cards.length - 1 - i) * 0.05 },
        );
      });
      thrown.current = true;
      return;
    }
    if (resized || still) {
      cards.forEach((it, i) => {
        const b = bodies.current.get(it.id);
        if (b)
          (["x", "y", "r", "s"] as const).forEach((k) => {
            b[k].stop();
            b[k].set(next[i][k]);
          });
      });
      thrown.current = true;
      return;
    }
    if (thrown.current && !rethrow) {
      cards.forEach((it, i) => send(it.id, next[i], { ...MOVE, delay: i * 0.02 }));
      return;
    }
    // Throw: each card starts below the stage, spinning, and lands in turn.
    const start = () => {
      thrown.current = true;
      const first = rethrow ? 0 : wait;
      if (entrance === "throw") {
        cards.forEach((it, i) => send(it.id, next[i], { ...LAND, delay: first + i * 0.07 }));
        return;
      }
      // Faster and faster, then a breath, then the last one, from higher up.
      let at = first;
      cards.forEach((it, i) => {
        const b = bodies.current.get(it.id);
        const last = i === cards.length - 1;
        const delay = (at += i === 0 ? 0 : last ? 0.36 : Math.max(0.07, 0.2 - i * 0.025));
        if (!b) return;
        const how = { duration: last ? 0.5 : 0.4, ease: [0.6, 0, 0.9, 0.5], delay } as const;
        animate(b.o, 1, { duration: 0.06, delay });
        send(it.id, { x: next[i].x, y: next[i].y, r: next[i].r }, how);
        animate(b.s, 1, {
          ...how,
          onComplete: () => {
            // The hit: whatever is already down jumps a little.
            cards.slice(0, i).forEach((o, j) => {
              const c = bodies.current.get(o.id);
              if (c && Math.abs(c.r.get() - next[j].r) < 3)
                animate(c.r, next[j].r, {
                  type: "spring",
                  stiffness: 300,
                  damping: 14,
                  velocity: (j % 2 ? 1 : -1) * (last ? 90 : 40),
                });
            });
          },
        });
      });
    };
    cards.forEach((it, i) => {
      const b = bodies.current.get(it.id);
      if (!b) return;
      if (entrance === "drop") {
        b.o.jump(0);
        b.x.jump(next[i].x * 2.2);
        b.y.jump(next[i].y * 2.2);
        b.r.jump(next[i].r + (i % 2 ? 35 : -35));
        b.s.jump(i === cards.length - 1 ? 3.6 : 2.6);
        return;
      }
      b.x.jump(next[i].x * 0.2);
      b.y.jump(stage.h * 1.1);
      b.r.jump(next[i].r + (i % 2 ? 70 : -70));
      b.s.jump(1);
    });
    if (rethrow) {
      start();
      return;
    }
    if (!ready) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          io.disconnect();
          start();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(stageRef.current!);
    return () => io.disconnect();
  }, [stage, foot, tidy, round, away, cards, still, send, ready, entrance, wait]);

  const putBack = (id: string) => {
    const s = spots.current.get(id);
    if (s) send(id, s);
    setHeld(null);
  };

  const pickUp = (id: string) => {
    const card = cards.find((c) => c.id === id);
    if (!stage || !card) return;
    if (held && held !== id) putBack(held);
    const box = cardBox(card, stage);
    raise(id);
    setHeld(id);
    setSaid(`${name(id)}. Picked up.`);
    send(id, {
      x: 0,
      y: 0,
      r: 0,
      s: Math.min((stage.w * 0.92) / box.width, (stage.h * 0.92) / box.height, 1.6),
    });
  };

  const toggle = (id: string) => {
    if (held === id) {
      putBack(id);
      setSaid(`${name(id)}. Put back.`);
    } else pickUp(id);
  };

  /** Slides the top card out from the side and tucks it under the rest. */
  const nextCard = async () => {
    if (away) {
      setAway(false);
      return;
    }
    if (busy.current || !stage || order.length < 2) return;
    const top = order[order.length - 1];
    const after = order[order.length - 2];
    const b = bodies.current.get(top);
    const s = spots.current.get(top);
    if (!b || !s) return;
    setHeld(null);
    setSaid(`${name(after)}. On top.`);
    const tuck = () => setRaised([top, ...order.slice(0, -1)]);
    if (still) {
      tuck();
      send(top, s);
      return;
    }
    busy.current = true;
    const side = b.x.get() >= 0 ? 1 : -1;
    animate(b.r, s.r + side * 14, MOVE);
    animate(b.s, s.s, MOVE);
    await animate(b.x, side * stage.w * 0.5, { duration: 0.2, ease: [0.23, 1, 0.32, 1] });
    tuck();
    // Its place may be another one by now, if the pile was tidied up meanwhile.
    send(top, spots.current.get(top) ?? s);
    busy.current = false;
  };

  return (
    <div
      {...rest}
      className={["pile", className].filter(Boolean).join(" ")}
      role="group"
      aria-label={label}
    >
      <div style={{ position: "relative" }}>
        {under}
        <ul
          className="pile__stage"
          data-float={(float && !tidy && !away) || undefined}
          ref={stageRef}
          inert={away}
          style={head ? ({ "--head": `${head}px` } as CSSProperties) : undefined}
          onKeyDown={(e) => {
            if (e.key === "Escape" && held) {
              e.stopPropagation();
              putBack(held);
            }
          }}
        >
          {items.map((it) => (
            <Card
              key={it.id}
              item={it}
              stage={stage}
              still={still}
              free={free}
              z={order.indexOf(it.id)}
              held={held === it.id}
              bodies={bodies}
              spots={spots}
              onRaise={raise}
              onTap={toggle}
              onDrag={() => setHeld(null)}
              send={send}
            />
          ))}
        </ul>
      </div>
      <div className="pile__bar">
        <button type="button" onClick={nextCard}>
          Next
        </button>
        <button
          type="button"
          onClick={() => {
            setAway(false);
            setTidy((t) => !t);
            setSaid(tidy ? "Piled up." : "Laid out in rows.");
          }}
        >
          {tidy ? "Pile up" : "Tidy up"}
        </button>
        <button
          type="button"
          onClick={() => {
            setAway(false);
            setTidy(false);
            setRound((r) => r + 1);
            setSaid("Thrown again.");
          }}
        >
          Throw again
        </button>
      </div>
      <p className="pile__sr" role="status">
        {said}
      </p>
    </div>
  );
}

type CardProps = {
  item: PileItem;
  stage: Stage | null;
  still: boolean;
  free: boolean;
  z: number;
  held: boolean;
  bodies: RefObject<Map<string, Body>>;
  spots: RefObject<Map<string, Spot>>;
  onRaise: (id: string) => void;
  onTap: (id: string) => void;
  onDrag: () => void;
  send: (id: string, to: Partial<Spot>, how?: object) => void;
};

function Card({
  item,
  stage,
  still,
  free,
  z,
  held,
  bodies,
  spots,
  onRaise,
  onTap,
  onDrag,
  send,
}: CardProps) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const r = useMotionValue(0);
  const s = useMotionValue(1);
  const o = useMotionValue(1);
  const grab = useRef<null | {
    px: number;
    py: number;
    moved: boolean;
    spin: number;
    trail: { t: number; x: number; y: number }[];
  }>(null);
  const wasDrag = useRef(false);
  const { id } = item;

  useLayoutEffect(() => {
    const all = bodies.current;
    all.set(id, { x, y, r, s, o });
    return () => {
      all.delete(id);
    };
  }, [bodies, id, x, y, r, s, o]);
  useEffect(() => () => [x, y, r, s, o].forEach((v) => v.stop()), [x, y, r, s, o]);

  const box = stage ? cardBox(item, stage) : { width: 0, height: 0 };
  // The middle of a card never leaves the stage, so it can always be grabbed again.
  const mx = stage ? Math.max(0, stage.w / 2 - 24) : 0;
  const my = stage ? Math.max(0, stage.h / 2 - 24) : 0;

  const down = (e: PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary) return;
    wasDrag.current = false;
    [x, y, r].forEach((v) => v.stop());
    e.currentTarget.setPointerCapture(e.pointerId);
    grab.current = {
      px: e.clientX,
      py: e.clientY,
      moved: false,
      spin: 0,
      trail: [{ t: e.timeStamp, x: e.clientX, y: e.clientY }],
    };
  };
  const move = (e: PointerEvent) => {
    const g = grab.current;
    if (!g) return;
    const dx = e.clientX - g.px;
    const dy = e.clientY - g.py;
    if (!g.moved) {
      if (Math.hypot(dx, dy) < 5) return;
      // A finger going up or down is scrolling. The browser takes over from here.
      if (!free && e.pointerType === "touch" && Math.abs(dy) > Math.abs(dx)) return;
      g.moved = true;
      wasDrag.current = true;
      onRaise(id);
      onDrag();
    }
    g.px = e.clientX;
    g.py = e.clientY;
    g.trail.push({ t: e.timeStamp, x: e.clientX, y: e.clientY });
    while (g.trail.length > 2 && e.timeStamp - g.trail[0].t > 80) g.trail.shift();
    x.set(clamp(x.get() + dx, -mx, mx));
    y.set(clamp(y.get() + dy, -my, my));
    if (!still) {
      // Held by a corner, a sheet turns. Held by the middle, it does not.
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const ox = e.clientX - (rect.left + rect.width / 2);
      const oy = e.clientY - (rect.top + rect.height / 2);
      const turn = ((ox * dy - oy * dx) / (box.width * box.width + box.height * box.height)) * 90;
      g.spin = g.spin * 0.7 + turn * 0.3;
      r.set(r.get() + turn);
    }
  };
  const up = (e: PointerEvent) => {
    const g = grab.current;
    grab.current = null;
    if (!g) return;
    if (e.type === "pointercancel") {
      // The browser took the gesture. Put the card back where it was.
      const p = spots.current.get(id);
      if (p) send(id, held && !g.moved ? { x: 0, y: 0, r: 0 } : p);
      return;
    }
    if (!g.moved) return; // A tap: click handles it.
    const a = g.trail[0];
    const b = g.trail[g.trail.length - 1];
    const dt = Math.max(1, b.t - a.t) / 1000;
    const fresh = e.timeStamp - b.t < 60;
    const vx = fresh ? (b.x - a.x) / dt : 0;
    const vy = fresh ? (b.y - a.y) / dt : 0;
    const scale = spots.current.get(id)?.s ?? 1;
    const rest = { x: x.get(), y: y.get(), r: still ? r.get() : 0, s: scale };
    if (still) {
      s.set(scale);
      spots.current.set(id, rest);
      return;
    }
    const slide = (axis: "x" | "y", v: MotionValue<number>, velocity: number, m: number) =>
      animate(v, v.get(), {
        type: "inertia",
        velocity,
        power: 0.22,
        timeConstant: 190,
        min: -m,
        max: m,
        bounceStiffness: 260,
        bounceDamping: 28,
        // Remember where it really stopped.
        onComplete: () => {
          const p = spots.current.get(id);
          if (p) spots.current.set(id, { ...p, [axis]: v.get() });
        },
      });
    slide("x", x, vx, mx);
    slide("y", y, vy, my);
    // Settle on the nearest readable angle, never upside down.
    const now = r.get();
    const whole = Math.round(now / 360) * 360;
    const land = whole + clamp(now - whole + g.spin * 6, -MAX_TILT, MAX_TILT);
    animate(r, land, { type: "spring", stiffness: 120, damping: 18, velocity: g.spin * 60 });
    animate(s, scale, MOVE);
    spots.current.set(id, {
      x: clamp(rest.x + vx * 0.22, -mx, mx),
      y: clamp(rest.y + vy * 0.22, -my, my),
      r: land,
      s: scale,
    });
  };
  const key = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 96 : 24;
    const d = (
      {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
      } as Record<string, number[]>
    )[e.key];
    if (!d) return;
    e.preventDefault();
    onRaise(id);
    onDrag();
    const p = spots.current.get(id);
    if (!p) return;
    const base = held ? { ...p, x: 0, y: 0 } : p;
    const to = { ...base, x: clamp(base.x + d[0], -mx, mx), y: clamp(base.y + d[1], -my, my) };
    spots.current.set(id, to);
    send(id, to);
  };

  return (
    <motion.li
      className="pile__card"
      data-held={held || undefined}
      style={
        {
          x,
          y,
          rotate: r,
          scale: s,
          opacity: o,
          zIndex: z,
          "--depth": z + 1,
          "--pace": pace(item.id),
          width: box.width,
          height: box.height,
          visibility: stage ? "visible" : "hidden",
        } as MotionStyle
      }
    >
      <button
        type="button"
        className="pile__grip"
        style={free ? { touchAction: "pinch-zoom" } : undefined}
        aria-label={item.label}
        aria-pressed={held}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClick={() => {
          if (wasDrag.current) {
            wasDrag.current = false;
            return;
          }
          onTap(id);
        }}
        onFocus={(e) => {
          if (e.currentTarget.matches(":focus-visible")) onRaise(id);
        }}
        onKeyDown={(e) => {
          wasDrag.current = false;
          key(e);
        }}
      >
        {item.content}
      </button>
    </motion.li>
  );
}
