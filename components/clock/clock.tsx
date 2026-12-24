"use client";

// Clock, from Bruto UI. https://brutoui.space
import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
  type ComponentPropsWithoutRef,
} from "react";
import "./clock.css";

export type ClockProps = {
  /** Shown over the time. */
  place: string;
  /** Time zone name, like "America/Argentina/Buenos_Aires". */
  zone: string;
  /** Open days: 0 is Sunday. */
  days?: number[];
  /** Opening and closing hour of the same day, 0 to 24. Halves are fine: 9.5 is 9:30. */
  from?: number;
  to?: number;
  /** Address, email, links. */
  children?: ReactNode;
} & Omit<ComponentPropsWithoutRef<"footer">, "children">;
const NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const two = (n: number) => String(n).padStart(2, "0");
const DAY = 24 * 60;
const hhmm = (min: number) => {
  const m = Math.round(min);
  return `${two(Math.floor(m / 60) % 24)}:${two(m % 60)}`;
};
const STEPS: Record<string, number> = {
  ArrowRight: 15,
  ArrowUp: 15,
  ArrowLeft: -15,
  ArrowDown: -15,
};

/** Minutes since Sunday at 00:00 in that place. -1 if the time zone doesn't exist. */
function minuteOfWeek(zone: string) {
  try {
    const p = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      weekday: "long",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date());
    const get = (t: string) => p.find((x) => x.type === t)!.value;
    return NAMES.indexOf(get("weekday")) * DAY + Number(get("hour")) * 60 + Number(get("minute"));
  } catch {
    return -1;
  }
}
const everySecond = (tell: () => void) => {
  const id = setInterval(tell, 1000);
  return () => clearInterval(id);
};

export function Clock({
  place,
  zone,
  days = [1, 2, 3, 4, 5],
  from = 10,
  to = 18,
  children,
  className,
  style,
  ...rest
}: ClockProps) {
  // The server can't know what time they will open the page, so there it is -1 and the time waits.
  const read = useCallback(() => minuteOfWeek(zone), [zone]);
  const now = useSyncExternalStore(everySecond, read, () => -1);
  const known = now >= 0;
  const day = known ? Math.floor(now / DAY) : -1;
  const [other, setOther] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const digits = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const [size, setSize] = useState(0);

  useLayoutEffect(() => {
    const el = box.current!;
    const d = digits.current!;
    const read = () => {
      const em = d.offsetWidth / parseFloat(getComputedStyle(d).fontSize);
      setSize(Math.floor(Math.min(el.clientWidth / em, el.clientHeight / 0.76)));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    const css = getComputedStyle(d);
    document.fonts
      ?.load(`${css.fontWeight} 100px ${css.fontFamily}`, "0123456789:")
      .then(read, () => {});
    return () => ro.disconnect();
  }, []);

  const min = other ?? (known ? now % DAY : 0);
  const today = days.includes(day);
  const open = today && min >= from * 60 && min < to * 60;
  let says = "";
  if (open) says = `Open until ${hhmm(to * 60)}`;
  else if (today && min < from * 60) says = `Closed. Opens at ${hhmm(from * 60)}`;
  else if (known) {
    const next = [1, 2, 3, 4, 5, 6, 7].find((n) => days.includes((day + n) % 7));
    const when = next === 1 ? "tomorrow" : NAMES[(day + (next ?? 0)) % 7];
    says = next ? `Closed. Opens ${when} at ${hhmm(from * 60)}` : "Closed";
  }

  return (
    <footer
      {...rest}
      className={["clock", className].filter(Boolean).join(" ")}
      data-open={known ? open : undefined}
      style={{ "--from": from / 24, "--to": to / 24, ...style } as CSSProperties}
    >
      <div className="clock__top">
        <p>
          {place}
          <br />
          {known ? NAMES[day] : "\u00a0"}
        </p>
        <p>{says}</p>
        <div>{children}</div>
      </div>
      <div ref={box} className="clock__box">
        {known && (
          <time className="clock__sr" dateTime={hhmm(min)}>
            {hhmm(min)}
          </time>
        )}
        <div
          ref={digits}
          className="clock__time"
          style={{ fontSize: size || 100, visibility: size && known ? "visible" : "hidden" }}
          aria-hidden="true"
        >
          {[...hhmm(min)].map((c, i) => (
            <span key={i}>{c}</span>
          ))}
        </div>
      </div>
      <div className="clock__day">
        {today && <span className="clock__hours" aria-hidden="true" />}
        <input
          ref={slider}
          type="range"
          min={0}
          max={DAY - 1}
          step={1}
          disabled={!known}
          value={min}
          aria-label={`Time in ${place}`}
          aria-valuetext={`${hhmm(min)}. ${says}`}
          onChange={(e) => setOther(Number(e.target.value))}
          onKeyDown={(e) => {
            const step = STEPS[e.key];
            if (!step) return;
            e.preventDefault();
            setOther(Math.min(DAY - 1, Math.max(0, min + step)));
          }}
        />
      </div>
      <div className="clock__foot">
        <span aria-hidden="true">00:00</span>
        {other !== null && (
          <button
            type="button"
            onClick={() => {
              setOther(null);
              slider.current?.focus(); // This button goes away, and the focus would go with it.
            }}
          >
            Back to now
          </button>
        )}
        <span aria-hidden="true">24:00</span>
      </div>
    </footer>
  );
}
