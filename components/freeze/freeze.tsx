"use client";

// Freeze, from Bruto UI. https://brutoui.space
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import "./freeze.css";

export type FreezePhoto = { src: string; alt: string; /** Width divided by height. Default 1. */ ratio?: number };
export type FreezeProps = {
  photos: FreezePhoto[];
  /** Names the group for screen readers. */
  label: string;
  /** Photo height as a share of the stage's shorter side. Default 0.5. */
  size?: number;
  /** Pixels between one copy and the next. Default 16. */
  gap?: number;
};
type Copy = { i: number; x: number; y: number };
const MOST = 4000;

export function Freeze({ photos, label, size = 0.5, gap = 16 }: FreezeProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const images = useRef<HTMLImageElement[]>([]);
  // Every copy on the page, as shares of the stage, so it can be drawn again at any size.
  const copies = useRef<Copy[]>([]);
  const grab = useRef<{ dx: number; dy: number } | null>(null);
  const [said, setSaid] = useState("");
  const help = useId();

  const box = useCallback((i: number) => {
    const el = canvas.current!, h = Math.min(el.clientWidth, el.clientHeight) * size;
    return { w: h * (photos[i].ratio ?? 1), h };
  }, [photos, size]);
  const stamp = useCallback((c: Copy) => {
    const el = canvas.current!, ctx = el.getContext("2d")!, img = images.current[c.i];
    if (!img?.naturalWidth) return;
    const { w, h } = box(c.i), x = Math.round(c.x * el.clientWidth - w / 2), y = Math.round(c.y * el.clientHeight - h / 2);
    const s = Math.max(w / img.naturalWidth, h / img.naturalHeight), sw = w / s, sh = h / s;
    ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
    ctx.strokeRect(x + 0.5, y + 0.5, Math.round(w) - 1, Math.round(h) - 1);
  }, [box]);
  const all = useCallback(() => {
    const el = canvas.current!, ctx = el.getContext("2d")!, dpr = Math.min(2, devicePixelRatio || 1);
    el.width = el.clientWidth * dpr; el.height = el.clientHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = getComputedStyle(el).color; ctx.lineWidth = 1; ctx.imageSmoothingQuality = "high";
    copies.current.forEach(stamp);
  }, [stamp]);
  const add = useCallback((c: Copy) => {
    copies.current.push(c);
    if (copies.current.length > MOST) copies.current.splice(0, MOST / 4);
    stamp(c);
  }, [stamp]);

  useEffect(() => {
    let live = true;
    if (!copies.current.length) copies.current = [{ i: 0, x: 0.5, y: 0.5 }];
    images.current = photos.map((p) => { const img = new Image(); img.onload = () => { if (live) all(); }; img.src = p.src; return img; });
    const ro = new ResizeObserver(all);
    ro.observe(canvas.current!);
    return () => { live = false; ro.disconnect(); };
  }, [photos, all]);

  const top = () => copies.current[copies.current.length - 1];
  /** Moves the top photo and leaves a copy at every step on the way. */
  const drag = (x: number, y: number) => {
    const el = canvas.current!, a = top(), W = el.clientWidth, H = el.clientHeight;
    x = Math.min(1, Math.max(0, x)); y = Math.min(1, Math.max(0, y));
    const n = Math.floor(Math.hypot((x - a.x) * W, (y - a.y) * H) / gap);
    const d = Math.hypot((x - a.x) * W, (y - a.y) * H);
    for (let k = 1; k <= n; k++) add({ i: a.i, x: a.x + ((x - a.x) * k * gap) / d, y: a.y + ((y - a.y) * k * gap) / d });
  };
  const at = (e: PointerEvent) => { const r = canvas.current!.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
  const down = (e: PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = at(e), el = canvas.current!, t = top(), b = box(t.i);
    const on = Math.abs((p.x - t.x) * el.clientWidth) < b.w / 2 && Math.abs((p.y - t.y) * el.clientHeight) < b.h / 2;
    // Away from the photo, a new one lands under the pointer.
    if (!on) { const i = (t.i + 1) % photos.length; add({ i, ...p }); setSaid(`${photos[i].alt}. On top.`); }
    grab.current = on ? { dx: t.x - p.x, dy: t.y - p.y } : { dx: 0, dy: 0 };
  };
  const move = (e: PointerEvent) => { const g = grab.current; if (g) { const p = at(e); drag(p.x + g.dx, p.y + g.dy); } };
  const up = () => { grab.current = null; };
  const key = (e: KeyboardEvent) => {
    const el = canvas.current!, s = gap * (e.shiftKey ? 6 : 2) + 0.5;
    const d = ({ ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] } as Record<string, number[]>)[e.key];
    if (!d) return;
    e.preventDefault();
    drag(top().x + d[0] / el.clientWidth, top().y + d[1] / el.clientHeight);
  };
  const next = () => {
    const t = top(), i = (t.i + 1) % photos.length, n = copies.current.length;
    add({ i, x: 0.2 + ((n * 0.618) % 1) * 0.6, y: 0.28 + ((n * 0.382) % 1) * 0.44 });
    setSaid(`${photos[i].alt}. On top.`);
  };
  const clean = () => { copies.current = [{ i: top().i, x: 0.5, y: 0.5 }]; all(); setSaid("Clean."); };

  return (
    <div className="freeze" role="group" aria-label={label}>
      <canvas ref={canvas} className="freeze__stage" tabIndex={0} role="img" aria-label={photos.map((p) => p.alt).join(", ")} aria-describedby={help}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key} />
      <div className="freeze__bar">
        <button type="button" onClick={next}>Next photo</button>
        <button type="button" onClick={clean}>Clean up</button>
      </div>
      <p id={help} className="freeze__sr">Drag a photo, or move it with the arrow keys. It leaves copies behind.</p>
      <p className="freeze__sr" role="status">{said}</p>
    </div>
  );
}
