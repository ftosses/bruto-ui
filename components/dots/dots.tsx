"use client";

// Dots, from Bruto UI. https://brutoui.space
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, type ComponentPropsWithoutRef } from "react";
import "./dots.css";

export type DotsProps = {
  src: string;
  alt: string;
  /** Colour of the ink. Default: the text colour. */
  ink?: string;
  /** Distance between dots, in pixels. Default 11. */
  gap?: number;
  /** How far the pointer pushes the dots, in pixels. 0 turns it off. Default 150. */
  reach?: number;
} & Omit<
  ComponentPropsWithoutRef<"canvas">,
  "role" | "aria-label" | "aria-hidden" | "width" | "height" | "children"
>;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export function Dots({
  src,
  alt,
  ink,
  gap: asked = 11,
  reach = 150,
  className,
  style,
  ...rest
}: DotsProps) {
  const gap = Math.max(2, asked); // Any closer and there are too many dots to draw.
  const still = useReducedMotion() ?? false;
  const canvas = useRef<HTMLCanvasElement>(null);
  const kick = useRef<() => void>(() => {});
  const shown = useRef<{ key: string; r: Float32Array } | null>(null);

  useEffect(() => {
    kick.current();
  }, [ink]);

  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    const img = new Image();
    let live = true;
    let raf = 0;
    let last = 0;
    let W = 0;
    let H = 0;
    let cols = 0;
    let rows = 0;
    let t = 1;
    let from = new Float32Array(0);
    let to = new Float32Array(0);
    let late = new Float32Array(0);
    const p = { x: 0, y: 0, gx: 0, gy: 0, on: 0, want: 0 };

    /** How big each dot has to be, from how dark the photo is there. */
    const read = () => {
      const c = document.createElement("canvas");
      c.width = cols;
      c.height = rows;
      const g = c.getContext("2d", { willReadFrequently: true })!;
      const s = Math.max((cols * gap) / img.naturalWidth, (rows * gap) / img.naturalHeight) / gap;
      g.imageSmoothingQuality = "high";
      g.drawImage(
        img,
        (cols - img.naturalWidth * s) / 2,
        (rows - img.naturalHeight * s) / 2,
        img.naturalWidth * s,
        img.naturalHeight * s,
      );
      const d = g.getImageData(0, 0, cols, rows).data;
      const dark = new Float32Array(cols * rows);
      for (let i = 0; i < dark.length; i++)
        dark[i] = 1 - (d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) / 255;
      // Stretch from the lightest to the darkest, so every photo prints with contrast.
      const sorted = Float32Array.from(dark).sort();
      const lo = sorted[Math.floor(sorted.length * 0.3)];
      const hi = sorted[Math.floor(sorted.length * 0.985)];
      return dark.map(
        (v) => Math.sqrt(Math.min(1, Math.max(0, (v - lo) / Math.max(0.05, hi - lo)))) * gap * 0.68,
      );
    };
    const paint = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = getComputedStyle(el).color;
      ctx.beginPath();
      const now = shown.current!.r;
      const R2 = reach * reach;
      for (let j = 0; j < rows; j++)
        for (let k = 0; k < cols; k++) {
          const i = j * cols + k;
          const u = t >= 1 ? 1 : ease(Math.min(1, Math.max(0, t * 1.8 - late[i] * 0.8)));
          let r = (now[i] = from[i] + (to[i] - from[i]) * u);
          if (r < 0.35) continue;
          let x = (k + 0.5) * gap;
          let y = (j + 0.5) * gap;
          if (p.on > 0.01) {
            const dx = x - p.x;
            const dy = y - p.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < R2) {
              const d = Math.sqrt(d2) || 1;
              const f = (1 - d / reach) ** 2 * p.on;
              x += (dx / d) * f * reach * 0.55;
              y += (dy / d) * f * reach * 0.55;
              r *= 1 - f * 0.55;
            }
          }
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, 6.2832);
        }
      ctx.fill();
    };
    const step = (now: number) => {
      const dt = Math.min(0.032, last ? (now - last) / 1000 : 1 / 60);
      last = now;
      if (t < 1) t = Math.min(1, t + dt / 0.95);
      const a = 1 - Math.exp(-dt * 14);
      const b = 1 - Math.exp(-dt * 8);
      p.x += (p.gx - p.x) * a;
      p.y += (p.gy - p.y) * a;
      p.on += (p.want - p.on) * b;
      paint();
      const busy =
        t < 1 ||
        Math.abs(p.gx - p.x) + Math.abs(p.gy - p.y) > 0.1 ||
        Math.abs(p.want - p.on) > 0.004;
      raf = busy ? requestAnimationFrame(step) : 0;
    };
    const run = () => {
      if (!raf && live && to.length) {
        last = 0;
        raf = requestAnimationFrame(step);
      }
    };
    kick.current = run;

    const lay = (fresh: boolean) => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      W = el.clientWidth;
      H = el.clientHeight;
      if (!W || !H || !img.naturalWidth) return;
      el.width = W * dpr;
      el.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(W / gap);
      rows = Math.ceil(H / gap);
      const key = `${cols}x${rows}`;
      to = read();
      const same = shown.current?.key === key;
      from = same ? shown.current!.r.slice() : new Float32Array(to.length);
      shown.current = { key, r: from.slice() };
      // The change starts at the pointer, or in the middle, and spreads.
      const ox = p.want ? p.gx : W / 2;
      const oy = p.want ? p.gy : H / 2;
      const far = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy));
      late = new Float32Array(to.length);
      for (let i = 0; i < late.length; i++)
        late[i] =
          Math.hypot(((i % cols) + 0.5) * gap - ox, (Math.floor(i / cols) + 0.5) * gap - oy) / far;
      t = still || (!fresh && !same) ? 1 : 0;
      paint();
      run();
    };
    const at = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const inside = x >= 0 && y >= 0 && x <= r.width && y <= r.height;
      if (inside && !p.want && p.on < 0.05) {
        p.x = x;
        p.y = y;
      }
      if (inside) {
        p.gx = x;
        p.gy = y;
      }
      p.want = inside ? 1 : 0;
      run();
    };
    const off = () => {
      p.want = 0;
      run();
    };
    const lift = (e: PointerEvent) => {
      if (e.pointerType === "touch") off();
    };
    const ro = new ResizeObserver(() => {
      if (el.clientWidth !== W || el.clientHeight !== H) lay(false);
    });
    img.onload = () => {
      if (live) {
        lay(true);
        ro.observe(el);
      }
    };
    img.crossOrigin = "anonymous";
    img.src = src;
    if (!still && reach > 0) {
      addEventListener("pointermove", at, { passive: true });
      addEventListener("pointerdown", at, { passive: true });
      addEventListener("pointerup", lift);
      addEventListener("pointercancel", off);
      document.documentElement.addEventListener("pointerleave", off);
    }
    return () => {
      live = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      removeEventListener("pointermove", at);
      removeEventListener("pointerdown", at);
      removeEventListener("pointerup", lift);
      removeEventListener("pointercancel", off);
      document.documentElement.removeEventListener("pointerleave", off);
    };
  }, [src, gap, reach, still]);

  return (
    <canvas
      {...rest}
      ref={canvas}
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      className={["dots", className].filter(Boolean).join(" ")}
      style={ink ? { color: ink, ...style } : style}
    />
  );
}
