"use client";

// Drawers, from Bruto UI. https://brutoui.space
import { motion, useReducedMotion, useSpring } from "motion/react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
  type ComponentPropsWithoutRef,
} from "react";
import "./drawers.css";

export type Drawer = {
  href: string;
  label: string;
  /** Second column. Hidden on phones. */
  note?: string;
  /** Last column. */
  end?: string;
  image: string;
};

export type DrawersProps = {
  items: Drawer[];
  /** Names the list for screen readers. */
  label: string;
  /** Width divided by height of the photos. Default 1. */
  ratio?: number;
  /** Called instead of following the link. */
  onGo?: (item: Drawer) => void;
} & Omit<
  ComponentPropsWithoutRef<"ul">,
  "label" | "aria-label" | "onPointerMove" | "onPointerDown" | "children"
>;

/** Height of a shut drawer. The same as --shut in the CSS. */
const SHUT = 44;
const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function Drawers({
  items,
  label,
  ratio = 1,
  onGo,
  className,
  style,
  ...rest
}: DrawersProps) {
  const still = useReducedMotion() ?? false;
  const list = useRef<HTMLUListElement>(null);
  const [picked, setPicked] = useState(0);
  // There can be fewer items than before.
  const open = Math.min(picked, items.length - 1);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const finger = useRef(false);
  const x = useSpring(0, { stiffness: 260, damping: 32 });

  const tall = Math.max(0, size.h - (items.length - 1) * SHUT);
  const room = Math.max(0, size.w - tall * ratio);
  /** Without a pointer, each photo gets its own place along the row. */
  const place = (i: number) => room * (0.3 + 0.55 * ((i * 0.618) % 1));

  useLayout(() => {
    const el = list.current!;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useLayout(() => {
    x.jump(place(open));
    // Only a new size moves it from here. Opening one does it on its own.
  }, [size.w, size.h, ratio]);

  const show = (i: number) => {
    setPicked(i);
    if (still) x.jump(place(i));
    else x.set(place(i));
  };

  const move = (e: PointerEvent) => {
    if (e.pointerType === "touch" || !items.length) return;
    const r = list.current!.getBoundingClientRect();
    // Equal bands, not the rows themselves. An open drawer always covers its own band,
    // so the list can move under a still pointer without changing its mind.
    const i = Math.min(
      items.length - 1,
      Math.max(0, Math.floor(((e.clientY - r.top) / r.height) * items.length)),
    );
    if (i !== open) setPicked(i);
    if (!still) x.set(Math.min(room, Math.max(0, e.clientX - r.left - (tall * ratio) / 2)));
  };

  const click = (e: MouseEvent, i: number) => {
    // A finger cannot hover: the first tap opens, the second one goes.
    if (finger.current && i !== open) {
      e.preventDefault();
      show(i);
      return;
    }
    if (!onGo || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onGo(items[i]);
  };

  return (
    <ul
      {...rest}
      ref={list}
      className={["drawers", className].filter(Boolean).join(" ")}
      aria-label={label}
      onPointerMove={move}
      onPointerDown={(e) => {
        finger.current = e.pointerType === "touch";
      }}
      style={
        {
          "--rows": items.length,
          // Before it is measured, the CSS has a good guess.
          "--open": size.h ? `${tall}px` : undefined,
          "--ratio": ratio,
          ...style,
        } as CSSProperties
      }
    >
      {items.map((it, i) => (
        <li key={`${i} ${it.href}`} className="drawers__row" data-open={i === open}>
          <a
            className="drawers__link"
            href={it.href}
            draggable={false}
            onClick={(e) => click(e, i)}
            onFocus={(e) => {
              if (e.currentTarget.matches(":focus-visible")) show(i);
            }}
            onKeyDown={() => {
              finger.current = false;
            }}
          >
            <span>{it.label}</span>
            <span>{it.note}</span>
            <span>{it.end}</span>
            <motion.div className="drawers__photo" style={{ x }}>
              <img src={it.image} alt="" draggable={false} />
            </motion.div>
          </a>
        </li>
      ))}
    </ul>
  );
}
