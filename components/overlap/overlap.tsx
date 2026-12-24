"use client";

// Overlap, from Bruto UI. https://brutoui.space
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ComponentPropsWithoutRef,
} from "react";
import "./overlap.css";

export type OverlapPhoto = {
  src: string;
  alt: string;
  /** Colour of the letters over this photo. Default white. */
  ink?: string;
};
export type OverlapProps = {
  /** One entry per line. Each line fills the width. */
  title: string[];
  photos: OverlapPhoto[];
  /** Photo height as a share of the stage. Default 0.72. */
  size?: number;
  /** Width divided by height. Default 0.8. */
  ratio?: number;
  /** The heading it is. Default "h1". */
  as?: "h1" | "h2" | "p";
} & Omit<
  ComponentPropsWithoutRef<"div">,
  "title" | "size" | "onPointerMove" | "onPointerDown" | "children"
>;
const SOFT = { stiffness: 170, damping: 24, mass: 0.9 };

export function Overlap({
  title,
  photos,
  size = 0.72,
  ratio = 0.8,
  as: Tag = "h1",
  className,
  ...rest
}: OverlapProps) {
  const still = useReducedMotion() ?? false;
  const stage = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [ems, setEms] = useState<number[]>([]);
  const [turn, setTurn] = useState(0);
  const now = turn % Math.max(1, photos.length); // Still a photo if the list gets shorter.
  const [before, setBefore] = useState<number | null>(null);
  const wipe = useMotionValue(1);
  const x = useSpring(0, SOFT);
  const y = useSpring(0, SOFT);
  const words = title.join("\n");

  let ph = box.h * size;
  let pw = ph * ratio;
  if (pw > box.w * 0.7) {
    pw = box.w * 0.7;
    ph = pw / ratio;
  }

  useLayoutEffect(() => {
    const el = stage.current!;
    let live = true;
    const read = () =>
      setBox((b) =>
        b.w === el.clientWidth && b.h === el.clientHeight
          ? b
          : { w: el.clientWidth, h: el.clientHeight },
      );
    const measure = () => {
      if (!live) return;
      const css = getComputedStyle(el);
      const ctx = document.createElement("canvas").getContext("2d")!;
      ctx.font = `${css.fontWeight} 100px ${css.fontFamily}`;
      // A line without letters takes no room.
      setEms(
        words
          .split("\n")
          .map((t) =>
            t.trim() ? ctx.measureText(t).width / 100 - 0.05 * (t.length - 1) : Infinity,
          ),
      );
    };
    read();
    measure();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    const css = getComputedStyle(el);
    document.fonts
      ?.load(`${css.fontWeight} 100px ${css.fontFamily}`, words)
      .then(measure, () => {});
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [words]);
  useLayoutEffect(() => {
    x.jump((box.w - pw) * 0.62);
    y.jump((box.h - ph) / 2);
  }, [box, pw, ph, x, y]);
  // The next photo is ready before anybody asks for it.
  const soon = photos.length > 1 ? photos[(now + 1) % photos.length].src : "";
  useEffect(() => {
    if (soon) new Image().src = soon;
  }, [soon]);
  useEffect(() => () => wipe.stop(), [wipe]);

  const PAD = 20;
  let sizes = ems.map((em) => Math.max(0, box.w - PAD * 2) / em);
  const tall = sizes.reduce((n, s) => n + s * 0.86, 0);
  const over = (box.h - PAD * 2) / tall;
  if (over < 1) sizes = sizes.map((s) => s * over);

  const move = (e: PointerEvent) => {
    if (still) return;
    const r = stage.current!.getBoundingClientRect();
    x.set(Math.min(box.w - pw, Math.max(0, e.clientX - r.left - pw / 2)));
    y.set(Math.min(box.h - ph, Math.max(0, e.clientY - r.top - ph / 2)));
  };
  const next = () => {
    setBefore(now);
    setTurn((now + 1) % photos.length);
    if (still) {
      setBefore(null);
      return;
    }
    wipe.jump(0);
    animate(wipe, 1, {
      duration: 0.55,
      ease: [0.77, 0, 0.18, 1],
      onComplete: () => setBefore(null),
    });
  };
  // The copy inside the photo moves the other way, so both titles are always in the same place.
  const bx = useTransform(x, (v) => -v);
  const by = useTransform(y, (v) => -v);
  const clip = useTransform(wipe, (v) => `inset(${(1 - v) * 100}% 0 0 0)`);
  const lines = title.map((t, i) => (
    <span key={i} className="overlap__line" style={{ fontSize: sizes[i] ?? 0 }}>
      {t}
    </span>
  ));
  const face = (i: number, wiping: boolean, alt: string) => (
    <motion.div
      key={i}
      className="overlap__face"
      style={{ color: photos[i].ink ?? "#fff", clipPath: wiping ? clip : undefined }}
    >
      <img src={photos[i].src} alt={alt} draggable={false} />
      <motion.div
        aria-hidden="true"
        className="overlap__title"
        style={{ x: bx, y: by, width: box.w, height: box.h }}
      >
        {lines}
      </motion.div>
    </motion.div>
  );

  const place = {
    x,
    y,
    width: pw,
    height: ph,
    visibility: box.w ? "visible" : "hidden",
  } as const;
  const shown = photos.length > 0 && (
    <>
      {before !== null && before < photos.length && face(before, false, "")}
      {face(now, before !== null, photos[now].alt)}
    </>
  );

  return (
    <div
      {...rest}
      ref={stage}
      className={["overlap", className].filter(Boolean).join(" ")}
      onPointerMove={move}
      onPointerDown={move}
    >
      <Tag className="overlap__title">
        <span className="overlap__sr">{title.join(" ")}</span>
        <span aria-hidden="true">{lines}</span>
      </Tag>
      {photos.length > 1 && (
        <motion.button type="button" className="overlap__photo" style={place} onClick={next}>
          {shown}
          <span className="overlap__sr">. Next photo</span>
        </motion.button>
      )}
      {/* One photo has no next one, so there is nothing to press. */}
      {photos.length === 1 && (
        <motion.div className="overlap__photo" style={place}>
          {shown}
        </motion.div>
      )}
    </div>
  );
}
