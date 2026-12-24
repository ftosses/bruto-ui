"use client";

// Press, from Bruto UI. https://brutoui.space
import { useReducedMotion } from "motion/react";
import { useLayoutEffect, useRef, type MouseEvent, type ReactNode } from "react";
import "./press.css";

export type PressPhoto = {
  src: string;
  alt: string;
  /** Width divided by height. Default 1.5. */
  ratio?: number;
  /** Takes half the page instead of all of it. On phones every photo is full width. */
  half?: boolean;
  caption?: string;
};
export type PressNext = { label: string; href: string };
export type PressProps = {
  /** The project's name. It fills the first screen, then the page presses it into a header. */
  title: string;
  /** One line under the name: client, year, role. */
  facts?: string[];
  /** The opening paragraph. */
  intro?: ReactNode;
  photos: PressPhoto[];
  /** Once the name has its normal proportions, it gets smaller instead of flatter, so it stays easy to read. */
  legible?: boolean;
  /** The project after this one. Its name grows from the bottom of the page. */
  next?: PressNext;
  /** Called instead of following the link to the next project. */
  onNext?: (next: PressNext) => void;
};

/** A word that can be drawn at any width and height, measured by its ink and not its line. */
function fit(el: HTMLElement) {
  const css = getComputedStyle(el), ctx = document.createElement("canvas").getContext("2d")!;
  ctx.font = `${css.fontWeight} 100px ${css.fontFamily}`;
  const m = ctx.measureText(el.textContent!), l = m.actualBoundingBoxLeft, w = l + m.actualBoundingBoxRight;
  const up = m.actualBoundingBoxAscent, h = up + m.actualBoundingBoxDescent;
  // Where the ink starts inside a line that is exactly 100px tall.
  const top = 50 + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 - up;
  return (x: number, y: number, W: number, H: number, legible = false) => {
    const sy = Math.max(0, H) / h, sx = legible ? Math.min(W / w, sy) : W / w;
    el.style.transform = `translate(${x + l * sx}px,${y - top * sy}px) scale(${sx},${sy})`;
  };
}

export function Press({ title, facts = [], intro, photos, legible, next, onNext }: PressProps) {
  const still = useReducedMotion() ?? false;
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const el = root.current!, $ = (c: string) => el.querySelector<HTMLElement>(`.press__${c}`);
    const head = $("head")!, paper = $("paper")!, rule = $("rule")!, word = $("word")!, line = $("facts")!;
    const link = $("next"), last = $("next-word"), foot = $("next-line");
    let raf = 0, draw = () => {};
    const read = () => {
      const a = fit(word), b = last && fit(last);
      const bar = head.offsetHeight, pad = parseFloat(getComputedStyle(head).paddingLeft), W = el.clientWidth - pad * 2;
      const full = line.offsetTop, tall = link ? link.offsetHeight - foot!.offsetHeight : 0;
      draw = () => {
        raf = 0;
        // The name is as tall as the room the page leaves it, and never shorter than the header.
        const h = still ? full : Math.min(full, Math.max(bar, full + el.getBoundingClientRect().top));
        const p = Math.min(pad, h * 0.16);
        paper.style.transform = `scaleY(${h / bar})`;
        rule.style.transform = `translateY(${h}px)`;
        a(pad, p, W, h - p * 2, legible);
        if (!link || !b) return;
        const seen = still ? tall : Math.min(tall, Math.max(0, innerHeight - link.getBoundingClientRect().top - foot!.offsetHeight));
        const q = Math.min(pad, seen * 0.16);
        b(pad, q, W, seen - q * 2);
        foot!.style.transform = `translateY(${seen - tall}px)`;
      };
      draw();
    };
    const wake = () => { raf ||= requestAnimationFrame(() => draw()); };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    let live = true;
    const css = getComputedStyle(word);
    document.fonts?.load(`${css.fontWeight} 100px ${css.fontFamily}`, title).then(() => { if (live) read(); }, () => {});
    addEventListener("scroll", wake, { passive: true });
    addEventListener("resize", read);
    return () => { live = false; cancelAnimationFrame(raf); ro.disconnect(); removeEventListener("scroll", wake); removeEventListener("resize", read); };
  }, [title, next?.label, still, legible, facts.length]);

  const go = (e: MouseEvent) => {
    if (!next || !onNext || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNext(next);
  };

  return (
    <article ref={root} className="press" data-still={still}>
      <div className="press__page">
        <header className="press__head">
          <div className="press__paper" />
          <div className="press__rule" />
          <h1><span className="press__sr">{title}</span><span className="press__word" aria-hidden="true">{title}</span></h1>
        </header>
        <ul className="press__facts">{facts.map((f) => <li key={f}>{f}</li>)}</ul>
        {intro && <div className="press__intro">{intro}</div>}
        <div className="press__photos">
          {photos.map((p) => (
            <figure key={p.src} data-half={p.half}>
              <img src={p.src} alt={p.alt} style={{ aspectRatio: p.ratio ?? 1.5 }} />
              {p.caption && <figcaption>{p.caption}</figcaption>}
            </figure>
          ))}
        </div>
      </div>
      {next && (
        <a className="press__next" href={next.href} onClick={go}>
          <span className="press__sr">Next project: {next.label}</span>
          <span className="press__next-word" aria-hidden="true">{next.label}</span>
          <span className="press__next-line" aria-hidden="true">Next project</span>
        </a>
      )}
    </article>
  );
}
