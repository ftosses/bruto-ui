"use client";

// Clock, from Bruto UI. https://brutoui.space
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import "./clock.css";

export type ClockProps = {
  /** Shown over the time. */
  place: string;
  /** Time zone name, like "America/Argentina/Buenos_Aires". */
  zone: string;
  /** Open days: 0 is Sunday. */
  days?: number[];
  /** Opening and closing hour, 0 to 24. Halves are fine: 9.5 is 9:30. */
  from?: number;
  to?: number;
  /** Address, email, links. */
  children?: ReactNode;
};
const NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const two = (n: number) => String(n).padStart(2, "0");
const hhmm = (min: number) => `${two(Math.floor(min / 60) % 24)}:${two(Math.round(min) % 60)}`;

function inZone(zone: string) {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: zone, weekday: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(Date.now());
  const get = (t: string) => p.find((x) => x.type === t)!.value;
  return { day: NAMES.indexOf(get("weekday")), min: Number(get("hour")) * 60 + Number(get("minute")) };
}

export function Clock({ place, zone, days = [1, 2, 3, 4, 5], from = 10, to = 18, children }: ClockProps) {
  const [now, setNow] = useState(() => inZone(zone));
  const [other, setOther] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const digits = useRef<HTMLTimeElement>(null);
  const [size, setSize] = useState(0);

  useEffect(() => {
    const tick = () => setNow((n) => { const m = inZone(zone); return m.min === n.min && m.day === n.day ? n : m; });
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [zone]);
  useLayoutEffect(() => {
    const el = box.current!, d = digits.current!;
    const read = () => { const em = d.offsetWidth / parseFloat(getComputedStyle(d).fontSize); setSize(Math.floor(Math.min(el.clientWidth / em, el.clientHeight / 0.76))); };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    const css = getComputedStyle(d);
    document.fonts?.load(`${css.fontWeight} 100px ${css.fontFamily}`, "0123456789:").then(read, () => {});
    return () => ro.disconnect();
  }, []);

  const min = other ?? now.min;
  const today = days.includes(now.day);
  const open = today && min >= from * 60 && min < to * 60;
  let says = "";
  if (open) says = `Open until ${hhmm(to * 60)}`;
  else if (today && min < from * 60) says = `Closed. Opens at ${hhmm(from * 60)}`;
  else {
    const next = [1, 2, 3, 4, 5, 6, 7].find((n) => days.includes((now.day + n) % 7));
    says = next ? `Closed. Opens ${next === 1 ? "tomorrow" : NAMES[(now.day + next) % 7]} at ${hhmm(from * 60)}` : "Closed";
  }

  return (
    <footer className="clock" data-open={open} style={{ "--from": from / 24, "--to": to / 24, "--at": min / 1439 } as CSSProperties}>
      <div className="clock__top"><p>{place}<br />{NAMES[now.day]}</p><p>{says}</p><div>{children}</div></div>
      <div ref={box} className="clock__box"><time ref={digits} className="clock__time" style={{ fontSize: size || 100, visibility: size ? "visible" : "hidden" }} aria-label={hhmm(min)}>{[...hhmm(min)].map((c, i) => <span key={i} aria-hidden="true">{c}</span>)}</time></div>
      <div className="clock__day">
        {today && <span className="clock__hours" aria-hidden="true" />}
        <input type="range" min={0} max={1439} step={1} value={min} aria-label={`Time in ${place}`} aria-valuetext={`${hhmm(min)}. ${says}`}
          onChange={(e) => setOther(Number(e.target.value))}
          onKeyDown={(e) => {
            const d = ({ ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15 } as Record<string, number>)[e.key];
            if (d) { e.preventDefault(); setOther(Math.min(1439, Math.max(0, min + d))); }
          }} />
      </div>
      <div className="clock__foot"><span aria-hidden="true">00:00</span>{other !== null && <button type="button" onClick={() => setOther(null)}>Back to now</button>}<span aria-hidden="true">24:00</span></div>
    </footer>
  );
}
