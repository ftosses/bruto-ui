"use client";

// Knock, from Bruto UI. https://brutoui.space
import { useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef } from "react";
import "./knock.css";

export type KnockProps = {
  /** Letters can fly out of the screen: put `overflow: clip` on the section around it. */
  text: string;
  /** Tag of the text. Default "p". */
  as?: "p" | "h1" | "h2" | "div";
  /** How hard the pointer hits. Default 1. */
  force?: number;
  /** How fast letters go home. Lower is lazier. Default 1. */
  spring?: number;
} & Omit<ComponentPropsWithoutRef<"p">, "children">;
type Letter = {
  el: HTMLElement;
  cx: number;
  cy: number;
  w: number;
  h: number;
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  vr: number;
  hit: number;
};
const clamp = (v: number, m: number) => Math.min(m, Math.max(-m, v));

export function Knock({
  text,
  as: Tag = "p",
  force = 1,
  spring = 1,
  className,
  ...rest
}: KnockProps) {
  const still = useReducedMotion() ?? false;
  const box = useRef<HTMLElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState(0);

  // As wide as the page.
  useLayoutEffect(() => {
    const el = box.current!;
    const w = word.current!;
    const read = () => {
      const em = w.offsetWidth / parseFloat(getComputedStyle(w).fontSize);
      setSize(em ? Math.floor((el.clientWidth / em) * 10) / 10 : 0); // Empty text has no width.
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    const css = getComputedStyle(w);
    document.fonts?.load(`${css.fontWeight} 100px ${css.fontFamily}`, text).then(read, () => {});
    return () => ro.disconnect();
  }, [text]);

  useEffect(() => {
    if (still || !size) return;
    const home = box.current!;
    const letters: Letter[] = [...word.current!.children].map((c) => {
      const el = c as HTMLElement;
      el.style.transform = "";
      return {
        el,
        cx: el.offsetLeft + el.offsetWidth / 2,
        cy: el.offsetTop + el.offsetHeight / 2,
        w: el.offsetWidth,
        h: size * 0.74,
        x: 0,
        y: 0,
        r: 0,
        vx: 0,
        vy: 0,
        vr: 0,
        hit: 0,
      };
    });
    let raf = 0;
    let last = 0;
    let prev: { x: number; y: number; t: number } | null = null;
    const step = (now: number) => {
      const dt = Math.min(0.032, last ? (now - last) / 1000 : 1 / 60);
      last = now;
      let busy = false;
      for (const l of letters) {
        // A beat of free flight after each hit, then the pull home takes over.
        l.hit = Math.max(0, l.hit - dt);
        const k = 62 * spring * (l.hit > 0 ? 0.25 : 1);
        const c = 6.4 * Math.sqrt(spring);
        l.vx += (-l.x * k - l.vx * c) * dt;
        l.vy += (-l.y * k - l.vy * c) * dt;
        l.vr += (-l.r * k - l.vr * c) * dt;
        l.x += l.vx * dt;
        l.y += l.vy * dt;
        l.r += l.vr * dt;
        const awake =
          Math.abs(l.x) + Math.abs(l.y) + Math.abs(l.r) > 0.05 ||
          Math.abs(l.vx) + Math.abs(l.vy) + Math.abs(l.vr) > 1;
        if (!awake) {
          l.x = l.y = l.r = l.vx = l.vy = l.vr = 0;
        }
        busy ||= awake;
        l.el.style.transform = awake ? `translate(${l.x}px,${l.y}px) rotate(${l.r}deg)` : "";
      }
      raf = busy ? requestAnimationFrame(step) : 0;
    };
    const wake = () => {
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(step);
      }
    };
    const spot = (e: PointerEvent) => {
      const r = word.current!.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp };
    };
    const move = (e: PointerEvent) => {
      const p = spot(e);
      const q = prev;
      prev = p;
      if (!q) return;
      const dt = (p.t - q.t) / 1000;
      if (dt <= 0 || dt > 0.12) return;
      const vx = clamp((p.x - q.x) / dt, 4200);
      const vy = clamp((p.y - q.y) / dt, 4200);
      if (Math.hypot(vx, vy) < 60) return;
      let any = false;
      for (const l of letters) {
        // Fast pointers skip pixels, so check the whole way between two positions.
        for (let i = 1; i <= 8; i++) {
          const dx = q.x + ((p.x - q.x) * i) / 8 - l.cx - l.x,
            dy = q.y + ((p.y - q.y) * i) / 8 - l.cy - l.y;
          if (Math.abs(dx) > l.w * 0.5 || Math.abs(dy) > l.h * 0.5) continue;
          const f = 0.34 * force;
          l.vx += (vx * 0.8 - l.vx) * f;
          l.vy += (vy * 0.8 - l.vy) * f;
          // Hit off centre and it spins.
          l.vr = clamp(l.vr + ((dx * vy - dy * vx) / (size * size)) * 150 * f, 900);
          l.hit = 0.16;
          any = true;
          break;
        }
      }
      if (any) wake();
    };
    const tap = (e: PointerEvent) => {
      const p = spot(e);
      prev = p;
      if (!home.contains(e.target as Node)) return;
      // A click is a thump: everything jumps away from it.
      for (const l of letters) {
        const dx = l.cx + l.x - p.x;
        const dy = l.cy + l.y - p.y;
        const d = Math.hypot(dx, dy) || 1;
        const push = (size * 5.2 * force) / (1 + d / size);
        l.vx += (dx / d) * push * 0.6;
        l.vy += (dy / d) * push * 0.4 - push * 0.7;
        l.vr += clamp((dx / d) * push * 0.22, 260);
        l.hit = 0.12;
      }
      wake();
    };
    const out = () => {
      prev = null;
    };
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerdown", tap, { passive: true });
    addEventListener("pointercancel", out);
    document.addEventListener("pointerleave", out);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("pointermove", move);
      removeEventListener("pointerdown", tap);
      removeEventListener("pointercancel", out);
      document.removeEventListener("pointerleave", out);
      letters.forEach((l) => {
        l.el.style.transform = "";
      });
    };
  }, [size, still, text, force, spring]);

  return (
    <Tag {...rest} ref={box as never} className={["knock", className].filter(Boolean).join(" ")}>
      <span className="knock__sr">{text}</span>
      <span
        ref={word}
        aria-hidden="true"
        className="knock__word"
        style={{ fontSize: size || 100, visibility: size ? "visible" : "hidden" }}
      >
        {[...text].map((c, i) => (
          <span key={i}>{c === " " ? "\u00a0" : c}</span>
        ))}
      </span>
    </Tag>
  );
}
