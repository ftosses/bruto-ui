"use client";

// Stretch, from Bruto UI. https://brutoui.space
import { useReducedMotion } from "motion/react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type ComponentPropsWithoutRef,
} from "react";
import "./stretch.css";

export type StretchItem = { href: string; label: string };
export type StretchProps = {
  items: StretchItem[];
  /** Names the menu for screen readers. */
  label: string;
  /** How much taller the closest word gets. Default 5. */
  pull?: number;
  /** Address of the page you are on. */
  current?: string;
  /** Called instead of following the link. */
  onGo?: (item: StretchItem) => void;
} & Omit<ComponentPropsWithoutRef<"nav">, "label" | "aria-label" | "children">;
type Box = { x: number; y: number; w: number; h: number };

export function Stretch({
  items,
  label,
  pull = 5,
  current,
  onGo,
  className,
  ...attributes
}: StretchProps) {
  const still = useReducedMotion() ?? false;
  const list = useRef<HTMLUListElement>(null);
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [near, setNear] = useState(-1);
  // Where the pointer is, in rows, and how strongly it pulls. Both follow their goals softly.
  const s = useRef({ at: 0, atV: 0, goal: 0, on: 0, onV: 0, want: 0, raf: 0, last: 0 });
  const names = items.map((i) => i.label).join("\n");

  // The exact outline of each word, so it touches all four sides of its row.
  useLayoutEffect(() => {
    let live = true;
    const read = () => {
      if (!live || !list.current) return;
      const css = getComputedStyle(list.current);
      const ctx = document.createElement("canvas").getContext("2d")!;
      ctx.font = `${css.fontWeight} 200px ${css.fontFamily}`;
      setBoxes(
        names.split("\n").map((t) => {
          const m = ctx.measureText(t);
          return {
            x: m.actualBoundingBoxLeft,
            y: m.actualBoundingBoxAscent,
            w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
            h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent,
          };
        }),
      );
    };
    read();
    const css = getComputedStyle(list.current!);
    document.fonts?.load(`${css.fontWeight} 200px ${css.fontFamily}`, names).then(read, () => {});
    return () => {
      live = false;
    };
  }, [names]);

  const draw = () =>
    rows.current.forEach((el, i) => {
      if (el)
        el.style.flexGrow = String(
          1 + pull * s.current.on * Math.exp(-(((i + 0.5 - s.current.at) / 0.62) ** 2)),
        );
    });
  /** Colour follows the word that is growing, never ahead of it. */
  const light = (at: number) => setNear(Math.min(items.length - 1, Math.max(0, Math.floor(at))));
  const run = () => {
    const v = s.current;
    if (still || v.raf) return;
    v.last = 0;
    const step = (now: number) => {
      const dt = Math.min(0.032, v.last ? (now - v.last) / 1000 : 1 / 60);
      v.last = now;
      v.atV += ((v.goal - v.at) * 620 - v.atV * 48) * dt;
      v.at += v.atV * dt;
      v.onV += ((v.want - v.on) * 130 - v.onV * 17) * dt;
      v.on += v.onV * dt;
      const done =
        Math.abs(v.goal - v.at) + Math.abs(v.atV) + Math.abs(v.want - v.on) + Math.abs(v.onV) <
        0.002;
      if (done) {
        v.at = v.goal;
        v.on = v.want;
      }
      draw();
      if (v.want) light(v.at);
      v.raf = done ? 0 : requestAnimationFrame(step);
    };
    v.raf = requestAnimationFrame(step);
  };
  useEffect(() => {
    const v = s.current;
    return () => {
      cancelAnimationFrame(v.raf);
      v.raf = 0;
    };
  }, []);

  const pullTo = (at: number) => {
    const v = s.current;
    if (v.want === 0 && v.on < 0.05) {
      v.at = at;
      v.atV = 0;
      light(at);
    }
    v.goal = at;
    v.want = 1;
    if (still) light(at);
    run();
  };
  const rest = () => {
    s.current.want = 0;
    setNear(-1);
    run();
  };
  // Equal bands, not the rows: they move under the pointer while they grow.
  const move = (e: PointerEvent) => {
    const r = list.current!.getBoundingClientRect();
    pullTo(((e.clientY - r.top) / r.height) * items.length);
  };
  const click = (e: MouseEvent, fromRow: number) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    // The word that is lit is the one that opens, even at the edge between two.
    const it = items[e.detail && near >= 0 ? near : fromRow] ?? items[fromRow];
    if (onGo) {
      e.preventDefault();
      onGo(it);
    } else if (it !== items[fromRow]) {
      e.preventDefault();
      location.assign(it.href);
    }
  };

  return (
    <nav
      {...attributes}
      aria-label={label}
      className={["stretch", className].filter(Boolean).join(" ")}
    >
      <ul
        ref={list}
        onPointerMove={move}
        onPointerDown={move}
        onPointerLeave={rest}
        onPointerCancel={rest}
      >
        {items.map((it, i) => (
          <li
            key={`${i} ${it.href}`}
            ref={(el) => {
              rows.current[i] = el;
            }}
            data-near={i === near || undefined}
          >
            <a
              href={it.href}
              draggable={false}
              aria-current={it.href === current ? "page" : undefined}
              onClick={(e) => click(e, i)}
              onFocus={(e) => {
                if (e.currentTarget.matches(":focus-visible")) pullTo(i + 0.5);
              }}
              onBlur={rest}
            >
              {/* Plain text until the letters are measured, then only for screen readers. */}
              <span className={boxes[i] ? "stretch__sr" : "stretch__plain"}>{it.label}</span>
              {boxes[i] && (
                <svg
                  aria-hidden="true"
                  viewBox={`0 0 ${boxes[i].w} ${boxes[i].h}`}
                  preserveAspectRatio="none"
                >
                  <text x={boxes[i].x} y={boxes[i].y} fontSize="200">
                    {it.label}
                  </text>
                </svg>
              )}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
