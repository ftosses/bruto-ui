"use client";

// Freeze, from Bruto UI. https://brutoui.space
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ComponentPropsWithoutRef,
} from "react";
import "./freeze.css";

export type FreezePhoto = {
  src: string;
  alt: string;
  /** Width divided by height. Default 1. */
  ratio?: number;
};
export type FreezeProps = {
  photos: FreezePhoto[];
  /** Names the group for screen readers. */
  label: string;
  /** Photo height as a share of the stage's shorter side. Default 0.5. */
  size?: number;
  /** Pixels between one copy and the next. Default 16. */
  gap?: number;
} & Omit<ComponentPropsWithoutRef<"div">, "label" | "size" | "role" | "aria-label" | "children">;
type Copy = { i: number; x: number; y: number };
/** Copies it remembers. After that, the oldest ones go. */
const MOST = 4000;

export function Freeze({ photos, label, size = 0.5, gap = 16, className, ...rest }: FreezeProps) {
  // The same photos in a new array are still the same photos: nothing loads again.
  const same = JSON.stringify(photos.map((p) => [p.src, p.ratio ?? 1]));
  const files = useMemo(() => JSON.parse(same) as [src: string, ratio: number][], [same]);
  const step = Math.max(1, gap);
  const canvas = useRef<HTMLCanvasElement>(null);
  const grip = useRef<HTMLDivElement>(null);
  const images = useRef<HTMLImageElement[]>([]);
  // Every copy on the page, as shares of the stage, so it can be drawn again at any size.
  const copies = useRef<Copy[]>([]);
  const grab = useRef<{ dx: number; dy: number } | null>(null);
  // A finger away from the photo can be a tap, a drag or a scroll of the page.
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [said, setSaid] = useState("");
  const help = useId();

  const top = () => copies.current[copies.current.length - 1];
  const box = useCallback(
    (i: number) => {
      const el = canvas.current!;
      const h = Math.min(el.clientWidth, el.clientHeight) * size;
      return { w: h * files[i][1], h };
    },
    [files, size],
  );
  const stamp = useCallback(
    (c: Copy) => {
      const el = canvas.current!;
      const ctx = el.getContext("2d")!;
      const img = images.current[c.i];
      if (!img?.naturalWidth) return;
      const { w, h } = box(c.i);
      if (!w || !h) return;
      const x = Math.round(c.x * el.clientWidth - w / 2);
      const y = Math.round(c.y * el.clientHeight - h / 2);
      const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const sw = w / s;
      const sh = h / s;
      ctx.drawImage(
        img,
        (img.naturalWidth - sw) / 2,
        (img.naturalHeight - sh) / 2,
        sw,
        sh,
        x,
        y,
        w,
        h,
      );
      ctx.strokeRect(x + 0.5, y + 0.5, Math.round(w) - 1, Math.round(h) - 1);
    },
    [box],
  );
  /** The grip is over the top photo. Only there, a finger drags instead of scrolling the page. */
  const place = useCallback(() => {
    const c = copies.current.at(-1);
    if (!c || !grip.current) return;
    const { w, h } = box(c.i);
    grip.current.style.cssText = `left:${c.x * 100}%;top:${c.y * 100}%;width:${w}px;height:${h}px`;
  }, [box]);
  const all = useCallback(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    const dpr = Math.min(2, devicePixelRatio || 1);
    el.width = el.clientWidth * dpr;
    el.height = el.clientHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = getComputedStyle(el).color;
    ctx.lineWidth = 1;
    ctx.imageSmoothingQuality = "high";
    copies.current.forEach(stamp);
    place();
  }, [stamp, place]);
  const add = useCallback(
    (c: Copy) => {
      copies.current.push(c);
      if (copies.current.length > MOST) copies.current.splice(0, MOST / 4);
      stamp(c);
      place();
    },
    [stamp, place],
  );

  useEffect(() => {
    if (!canvas.current) return;
    let live = true;
    // The photos can change, and there can be fewer than before.
    copies.current = copies.current.filter((c) => c.i < files.length);
    if (!copies.current.length) copies.current = [{ i: 0, x: 0.5, y: 0.5 }];
    images.current = files.map(([src]) => {
      const img = new Image();
      img.onload = () => {
        if (live) all();
      };
      img.src = src;
      return img;
    });
    const ro = new ResizeObserver(all);
    ro.observe(canvas.current);
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [files, all]);

  /** Moves the top photo and leaves a copy at every step on the way. */
  const drag = (x: number, y: number) => {
    const el = canvas.current!;
    const a = top();
    const W = el.clientWidth;
    const H = el.clientHeight;
    x = Math.min(1, Math.max(0, x));
    y = Math.min(1, Math.max(0, y));
    const d = Math.hypot((x - a.x) * W, (y - a.y) * H);
    const n = Math.floor(d / step);
    for (let k = 1; k <= n; k++)
      add({ i: a.i, x: a.x + ((x - a.x) * k * step) / d, y: a.y + ((y - a.y) * k * step) / d });
  };
  const at = (e: PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  };
  const land = (p: { x: number; y: number }) => {
    const i = (top().i + 1) % photos.length;
    add({ i, ...p });
    setSaid(`${photos[i].alt}. On top.`);
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = at(e);
    const el = canvas.current!;
    const t = top();
    const b = box(t.i);
    const on =
      Math.abs((p.x - t.x) * el.clientWidth) < b.w / 2 &&
      Math.abs((p.y - t.y) * el.clientHeight) < b.h / 2;
    if (!on && e.pointerType === "touch") {
      touch.current = p;
      return;
    }
    // Away from the photo, a new one lands under the pointer.
    if (!on) land(p);
    grab.current = on ? { dx: t.x - p.x, dy: t.y - p.y } : { dx: 0, dy: 0 };
  };
  const move = (e: PointerEvent) => {
    const start = touch.current;
    if (start && e.isPrimary) {
      const p = at(e);
      const el = canvas.current!;
      const dx = Math.abs(p.x - start.x) * el.clientWidth;
      const dy = Math.abs(p.y - start.y) * el.clientHeight;
      if (dx < 8 || dx < dy) return;
      touch.current = null;
      land(start);
      grab.current = { dx: 0, dy: 0 };
    }
    const g = grab.current;
    if (g && e.isPrimary) {
      const p = at(e);
      drag(p.x + g.dx, p.y + g.dy);
    }
  };
  const up = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    // "pointercancel" means that the page took the finger to scroll.
    if (touch.current && e.type === "pointerup") land(touch.current);
    touch.current = null;
    grab.current = null;
  };
  const key = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const el = canvas.current!;
    const s = step * (e.shiftKey ? 6 : 2) + 0.5;
    const d = (
      { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] } as Record<
        string,
        number[]
      >
    )[e.key];
    if (!d) return;
    e.preventDefault();
    drag(top().x + d[0] / el.clientWidth, top().y + d[1] / el.clientHeight);
  };
  const next = () => {
    const t = top();
    const i = (t.i + 1) % photos.length;
    const n = copies.current.length;
    add({ i, x: 0.2 + ((n * 0.618) % 1) * 0.6, y: 0.28 + ((n * 0.382) % 1) * 0.44 });
    setSaid(`${photos[i].alt}. On top.`);
  };
  const clean = () => {
    copies.current = [{ i: top().i, x: 0.5, y: 0.5 }];
    all();
    setSaid("Clean.");
  };

  if (!photos.length) return null;
  return (
    <div
      {...rest}
      className={["freeze", className].filter(Boolean).join(" ")}
      role="group"
      aria-label={label}
    >
      <div
        className="freeze__stage"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        <canvas
          ref={canvas}
          tabIndex={0}
          role="img"
          aria-label={photos.map((p) => p.alt).join(", ")}
          aria-describedby={help}
          onKeyDown={key}
        />
        <div ref={grip} className="freeze__grip" />
      </div>
      <div className="freeze__bar">
        <button type="button" onClick={next}>
          Next photo
        </button>
        <button type="button" onClick={clean}>
          Clean up
        </button>
      </div>
      <p id={help} className="freeze__sr">
        Drag a photo, or move it with the arrow keys. It leaves copies behind.
      </p>
      <p className="freeze__sr" role="status">
        {said}
      </p>
    </div>
  );
}
