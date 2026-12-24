"use client";

// Corners, from Bruto UI. https://brutoui.space
import { animate, useMotionValue, useReducedMotion } from "motion/react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ComponentPropsWithoutRef,
} from "react";
import "./corners.css";

export type Corner = {
  href: string;
  /** Read aloud. */
  label: string;
  /** Photo behind the word. Best wide (16:9), with the subject in the middle and air around it: every quarter frames it whole. */
  image?: string;
  /** Colour of the words over this photo. Use a light one for dark photos. */
  ink?: string;
};

export type CornersProps = {
  /** In order: top left, top right, bottom left, bottom right. */
  items: [Corner, Corner, Corner, Corner];
  /** true: the words fill the screen. false: they wait in the corners. */
  open: boolean;
  /** href of the page you are on. */
  current?: string;
  /** Called when the photo has filled the screen. Change the page here. Default: a normal page load. */
  onGo?: (item: Corner) => void;
  /** Names the navigation for screen readers. */
  label?: string;
  /** Behind the words while they wait in the corners. "transparent" lets the page through. */
  paper?: string;
} & Omit<ComponentPropsWithoutRef<"nav">, "open" | "label" | "aria-label" | "children">;

type Ink = { left: number; top: number; w: number; h: number };

const FOLLOW = { type: "spring", stiffness: 260, damping: 32 } as const;
const FLOOD = { duration: 0.42, ease: [0.76, 0, 0.24, 1] } as const;
const SETTLE = { type: "spring", stiffness: 320, damping: 36 } as const;
const REACH = 0.24; // How small the other words can get.
const MARGIN = 8; // From the screen edge, in the corners.
const PAD = 12; // Around a word, so it is easy to hit.
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function Corners({
  items,
  open,
  current,
  onGo,
  label = "Main",
  paper,
  className,
  style,
  ...rest
}: CornersProps) {
  const still = useReducedMotion() ?? false;
  const nav = useRef<HTMLElement>(null);
  const inks = useRef<Ink[]>([]);
  const going = useRef(false);
  // true: every quarter frames its own photo. false: windows onto the full-screen photo, so it lines up with the next page.
  const framed = useRef(open);
  const lead = useRef(-1); // The last one clicked.
  const [active, setActive] = useState<number | null>(null);
  // The four quarters meet at one point. Moving that point is the whole effect.
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);
  const o = useMotionValue(open ? 1 : 0);

  const draw = useCallback(() => {
    const el = nav.current;
    if (!el || inks.current.length < 4) return;
    const W = el.clientWidth;
    const H = el.clientHeight;
    if (!W || !H) return; // Hidden for now. The observer calls again.
    const t = o.get();
    const X = x.get() * W;
    const Y = y.get() * H;
    const small = clamp(W * 0.034, 24, 44); // Font size in the corners.
    el.querySelectorAll<HTMLElement>(".corners__link").forEach((a, i) => {
      const right = i % 2;
      const low = i > 1 ? 1 : 0;
      const g = inks.current[i];
      const rw = (g.w / 100) * small + PAD * 2;
      const rh = (g.h / 100) * small + PAD * 2;
      const w = Math.max(0, mix(rw, right ? W - X : X, t));
      const h = Math.max(0, mix(rh, low ? H - Y : Y, t));
      const left = mix(right ? W - MARGIN - rw : MARGIN, right ? X : 0, t);
      const top = mix(low ? H - MARGIN - rh : MARGIN, low ? Y : 0, t);
      a.style.transform = `translate(${left}px, ${top}px)`;
      // Half a pixel over, so no seam shows between two photos.
      a.style.width = `${w + 0.5 * t}px`;
      a.style.height = `${h + 0.5 * t}px`;
      const img = a.querySelector("img");
      if (img) {
        const f = framed.current;
        // Extra height pushes the subject away from the word. None left once the photo fills the screen.
        const extra = f ? h * 0.22 * (1 - Math.min(1, (w * h) / (W * H))) : 0;
        img.style.width = `${f ? w + 1 : W}px`;
        img.style.height = `${f ? h + 1 + extra : H}px`;
        img.style.transform = f
          ? `translateY(${low ? -extra : 0}px)`
          : `translate(${-left}px, ${-top}px)`;
        // Between pages only the clicked photo shows. The others would be patches over it.
        img.style.opacity = f || i === lead.current ? "1" : "0";
      }
      // The word keeps its shape. It only gets bigger, held by its corner.
      const pad = mix(PAD, MARGIN + PAD, t);
      const big = Math.min(((w - pad * 2) / g.w) * 100 * 0.86, h * 0.25, W * 0.13);
      const k = Math.max(0.0001, mix(small, Math.max(small * 0.6, big), t)) / 100;
      const tx = right ? w - pad - g.w * k : pad;
      const ty = low ? h - pad - g.h * k : pad;
      a.querySelector("text")!.setAttribute(
        "transform",
        `translate(${tx + g.left * k} ${ty + g.top * k}) scale(${k})`,
      );
    });
    el.dataset.settled = String(t < 0.02);
    el.style.visibility = "visible";
  }, [x, y, o]);

  const words = items.map((i) => i.label).join("\n");
  useLayoutEffect(() => {
    const el = nav.current!;
    let live = true;
    const measure = () => {
      if (!live) return;
      const c = document.createElement("canvas").getContext("2d")!;
      const s = getComputedStyle(el);
      c.font = `${s.fontWeight} 100px ${s.fontFamily}`;
      c.letterSpacing = "-3px"; // Same as the text in corners.css.
      inks.current = words.split("\n").map((word) => {
        const m = c.measureText(word);
        return {
          left: m.actualBoundingBoxLeft,
          top: m.actualBoundingBoxAscent,
          // 1 instead of 0 for a word without letters, so nothing is divided by zero.
          w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight || 1,
          h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 1,
        };
      });
      draw();
    };
    measure();
    const s = getComputedStyle(el);
    document.fonts?.load(`${s.fontWeight} 100px ${s.fontFamily}`, words).then(measure, () => {});
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    const off = [x, y, o].map((v) => v.on("change", draw));
    return () => {
      live = false;
      ro.disconnect();
      off.forEach((f) => f());
    };
  }, [words, draw, x, y, o]);

  useEffect(() => () => [x, y, o].forEach((v) => v.stop()), [x, y, o]);

  const meet = useCallback(
    (nx: number, ny: number, how: object = FOLLOW) => {
      if (still) {
        x.jump(0.5);
        y.jump(0.5);
        return;
      }
      animate(x, nx, how);
      animate(y, ny, how);
    },
    [still, x, y],
  );

  /** Leans the meeting point away from one corner, so its quarter grows. */
  const favour = useCallback(
    (i: number) => meet(i % 2 ? REACH : 1 - REACH, i > 1 ? REACH : 1 - REACH),
    [meet],
  );

  // Only when `open` really changes: not at the start, and not twice in StrictMode.
  const was = useRef(open);
  useEffect(() => {
    if (was.current === open) return;
    was.current = open;
    setActive(null);
    if (open) framed.current = true;
    if (still) {
      o.jump(open ? 1 : 0);
      x.jump(0.5);
      y.jump(0.5);
      return;
    }
    if (open) meet(0.5, 0.5);
    const a = animate(o, open ? 1 : 0, SETTLE);
    // Back to the middle once out of sight, ready for the next opening.
    if (!open)
      a.then(() => {
        if (!going.current && o.get() < 0.01) {
          x.jump(0.5);
          y.jump(0.5);
        }
      });
  }, [open, still, o, x, y, meet]);

  useEffect(() => {
    if (!open) return;
    const move = (e: PointerEvent) => {
      if (going.current) return;
      const px = e.clientX / innerWidth;
      const py = e.clientY / innerHeight;
      setActive((px > 0.5 ? 1 : 0) + (py > 0.5 ? 2 : 0));
      // Mirrored: the further into a corner you go, the more room it gets.
      meet(clamp(1.25 - px * 1.5, REACH, 1 - REACH), clamp(1.25 - py * 1.5, REACH, 1 - REACH));
    };
    const leave = () => {
      if (!going.current) {
        setActive(null);
        meet(0.5, 0.5);
      }
    };
    addEventListener("pointermove", move);
    addEventListener("pointerdown", move);
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerdown", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, [open, meet]);

  const go = async (e: MouseEvent, i: number) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
      return;
    e.preventDefault();
    const item = items[i];
    if (going.current || (!open && item.href === current)) return;
    const arrive = () => (onGo ? onGo(item) : location.assign(item.href));
    if (still) {
      arrive();
      return;
    }
    going.current = true;
    lead.current = i;
    setActive(i);
    if (!open) framed.current = false;
    // From the corners, every quarter starts squeezed against the edges and only this one opens.
    if (o.get() < 0.5) {
      x.jump(i % 2 ? 0 : 1);
      y.jump(i > 1 ? 0 : 1);
    }
    const flood = Promise.all([
      animate(x, i % 2 ? 0 : 1, FLOOD),
      animate(y, i > 1 ? 0 : 1, FLOOD),
      animate(o, 1, FLOOD),
    ]);
    // A busy computer must never keep the page from changing.
    await Promise.race([flood, new Promise((r) => setTimeout(r, 1000))]);
    going.current = false;
    if (!nav.current) return; // The page changed some other way meanwhile, for instance with Back.
    framed.current = false; // Full screen now: both framings are the same picture.
    arrive();
    // Same `open` as before: nobody else will send the words back.
    if (!open) {
      setActive(null);
      animate(o, 0, SETTLE);
    }
  };

  return (
    <nav
      {...rest}
      ref={nav}
      className={["corners", className].filter(Boolean).join(" ")}
      aria-label={label}
      data-open={open || active !== null}
      style={{ visibility: "hidden", "--corners-paper": paper, ...style } as CSSProperties}
    >
      <ul>
        {items.map((it, i) => (
          <li key={`${i} ${it.href}`}>
            <a
              className="corners__link"
              href={it.href}
              aria-label={it.label}
              aria-current={it.href === current ? "page" : undefined}
              data-active={active === i}
              draggable={false}
              style={{
                zIndex: active === i ? 2 : undefined,
                color: open ? it.ink : items.find((other) => other.href === current)?.ink,
              }}
              onClick={(e) => go(e, i)}
              onFocus={(e) => {
                if (open && !going.current && e.currentTarget.matches(":focus-visible")) {
                  setActive(i);
                  favour(i);
                }
              }}
            >
              {it.image && <img src={it.image} alt="" draggable={false} />}
              <svg aria-hidden="true">
                <text fontSize="100">{it.label}</text>
              </svg>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
