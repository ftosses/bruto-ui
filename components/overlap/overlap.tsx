"use client";

// Overlap, from Bruto UI. https://brutoui.space
import { animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import "./overlap.css";

export type OverlapPhoto = { src: string; alt: string; /** Colour of the letters over this photo. Default white. */ ink?: string };
export type OverlapProps = {
  /** One entry per line. Each line fills the width. */
  title: string[];
  photos: OverlapPhoto[];
  /** Photo height as a share of the stage. Default 0.72. */
  size?: number;
  /** Width divided by height. Default 0.8. */
  ratio?: number;
};
const SOFT = { stiffness: 170, damping: 24, mass: 0.9 };

export function Overlap({ title, photos, size = 0.72, ratio = 0.8 }: OverlapProps) {
  const still = useReducedMotion() ?? false;
  const stage = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [ems, setEms] = useState<number[]>([]);
  const [now, setNow] = useState(0);
  const [before, setBefore] = useState<number | null>(null);
  const wipe = useMotionValue(1);
  const x = useSpring(0, SOFT), y = useSpring(0, SOFT);
  const words = title.join("\n");

  let ph = box.h * size, pw = ph * ratio;
  if (pw > box.w * 0.7) { pw = box.w * 0.7; ph = pw / ratio; }

  useLayoutEffect(() => {
    const el = stage.current!;
    const read = () => setBox((b) => (b.w === el.clientWidth && b.h === el.clientHeight ? b : { w: el.clientWidth, h: el.clientHeight }));
    const measure = () => {
      const css = getComputedStyle(el), ctx = document.createElement("canvas").getContext("2d")!;
      ctx.font = `${css.fontWeight} 100px ${css.fontFamily}`;
      setEms(words.split("\n").map((t) => ctx.measureText(t).width / 100 - 0.05 * (t.length - 1)));
    };
    read(); measure();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    const css = getComputedStyle(el);
    document.fonts?.load(`${css.fontWeight} 100px ${css.fontFamily}`, words).then(measure, () => {});
    return () => ro.disconnect();
  }, [words]);
  useLayoutEffect(() => { x.jump((box.w - pw) * 0.62); y.jump((box.h - ph) / 2); }, [box.w, box.h]); // eslint-disable-line

  const PAD = 20;
  let sizes = ems.map((em) => (box.w - PAD * 2) / em);
  const tall = sizes.reduce((n, s) => n + s * 0.86, 0), over = (box.h - PAD * 2) / tall;
  if (over < 1) sizes = sizes.map((s) => s * over);

  const move = (e: PointerEvent) => {
    if (still) return;
    const r = stage.current!.getBoundingClientRect();
    x.set(Math.min(box.w - pw, Math.max(0, e.clientX - r.left - pw / 2)));
    y.set(Math.min(box.h - ph, Math.max(0, e.clientY - r.top - ph / 2)));
  };
  const next = () => {
    if (photos.length < 2) return;
    setBefore(now); setNow((now + 1) % photos.length);
    if (still) { setBefore(null); return; }
    wipe.jump(0);
    animate(wipe, 1, { duration: 0.55, ease: [0.77, 0, 0.18, 1], onComplete: () => setBefore(null) });
  };
  // The copy inside the photo moves the other way, so both titles are always in the same place.
  const bx = useTransform(x, (v) => -v), by = useTransform(y, (v) => -v);
  const clip = useTransform(wipe, (v) => `inset(${(1 - v) * 100}% 0 0 0)`);
  const lines = title.map((t, i) => <span key={i} className="overlap__line" style={{ fontSize: sizes[i] ?? 0 }}>{t}</span>);
  const face = (i: number, top: boolean) => (
    <motion.div key={i} className="overlap__face" style={{ color: photos[i].ink ?? "#fff", clipPath: top ? clip : undefined }}>
      <img src={photos[i].src} alt="" draggable={false} />
      <motion.div aria-hidden="true" className="overlap__title" style={{ x: bx, y: by, width: box.w, height: box.h }}>{lines}</motion.div>
    </motion.div>
  );

  return (
    <div ref={stage} className="overlap" onPointerMove={move} onPointerDown={move}>
      <h1 className="overlap__title" aria-label={title.join(" ")}>{lines}</h1>
      <motion.button type="button" className="overlap__photo" aria-label={`${photos[now].alt}. Next photo`} style={{ x, y, width: pw, height: ph, visibility: box.w ? "visible" : "hidden" }} onClick={next}>
        {before !== null && face(before, false)}
        {face(now, before !== null)}
      </motion.button>
    </div>
  );
}
