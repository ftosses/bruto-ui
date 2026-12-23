"use client";

// Letter, from Bruto UI. https://brutoui.space
import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import "./letter.css";

export type LetterField = {
  name: string;
  /** Read aloud. Say what goes in the gap. */
  label: string;
  placeholder: string;
  type?: "text" | "email" | "tel";
  autoComplete?: string;
  /** The answer may run over several lines. */
  long?: boolean;
  /** Makes it a list to pick from. */
  options?: string[];
};
export type LetterProps = {
  /** The sentence: text and gaps, in order. */
  parts: (string | LetterField)[];
  action?: string;
  /** Replaces the sentence once it is sent. */
  thanks: (data: Record<string, string>) => string;
  /** Throw to say it did not arrive. */
  onSend: (data: Record<string, string>) => void | Promise<void>;
};

export function Letter({ parts, action = "Send", thanks, onSend }: LetterProps) {
  const form = useRef<HTMLFormElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLParagraphElement>(null);
  const [data, setData] = useState<Record<string, string>>({});
  const [state, setState] = useState<"write" | "sending" | "sent">("write");
  const [wrong, setWrong] = useState<{ name: string; says: string } | null>(null);
  const wrongId = useId();
  // The button is gone once it is sent, so the answer takes the focus.
  useEffect(() => { if (state === "sent") text.current?.focus(); }, [state]);
  const fields = parts.filter((p): p is LetterField => typeof p !== "string");

  // The largest size at which the whole sentence still fits the page.
  const fit = useRef(() => {});
  fit.current = () => {
    const el = page.current, p = text.current;
    if (!el || !p) return;
    let lo = 20, hi = 420;
    while (hi - lo > 0.5) {
      const mid = (lo + hi) / 2;
      p.style.fontSize = `${mid}px`;
      if (p.offsetHeight <= el.clientHeight && p.scrollWidth <= el.clientWidth) lo = mid; else hi = mid;
    }
    p.style.fontSize = `${lo}px`;
  };
  useLayoutEffect(() => { fit.current(); }, [data, state]);
  useLayoutEffect(() => {
    const ro = new ResizeObserver(() => fit.current());
    ro.observe(page.current!);
    document.fonts?.ready.then(() => fit.current());
    return () => ro.disconnect();
  }, []);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (state !== "write") return;
    for (const f of fields) {
      const el = form.current!.querySelector<HTMLInputElement>(`[data-field="${f.name}"]`)!;
      const empty = !(data[f.name] ?? "").trim();
      if (empty || (el.validity && !el.validity.valid)) { setWrong({ name: f.name, says: `${empty ? "Still missing" : "Check"}: ${f.label.toLowerCase()}` }); el.focus(); return; }
    }
    setWrong(null); setState("sending");
    try { await onSend(data); setState("sent"); } catch { setState("write"); setWrong({ name: "", says: "It did not arrive. Try again." }); }
  };
  const write = (f: LetterField, v: string) => { setData((d) => ({ ...d, [f.name]: v })); if (wrong) setWrong(null); };

  return (
    <form ref={form} className="letter" noValidate onSubmit={send}>
      <div ref={page} className="letter__page">
        <p ref={text} className="letter__text" tabIndex={state === "sent" ? -1 : undefined}>
          {state === "sent" ? thanks(data) : parts.map((p, i) => {
            if (typeof p === "string") return <span key={i}>{i ? p.replace(/^[.,;:!?]+/, "") : p}</span>;
            // A full stop never starts a line: it stays with its gap.
            const after = parts[i + 1], stop = typeof after === "string" ? after.match(/^[.,;:!?]+/)?.[0] : undefined;
            const v = data[p.name] ?? "", bad = wrong?.name === p.name;
            const common = { name: p.name, "data-field": p.name, "aria-label": p.label, "aria-invalid": bad || undefined, "aria-describedby": bad ? wrongId : undefined, value: v };
            // A long answer is part of the sentence, so it breaks into lines like the rest of it.
            if (p.long) return (
              <span key={p.name}><span className="letter__long" contentEditable="plaintext-only" role="textbox" tabIndex={0} spellCheck={false} data-field={p.name} data-placeholder={p.placeholder} data-empty={!v || undefined}
                aria-label={p.label} aria-invalid={bad || undefined} aria-describedby={bad ? wrongId : undefined}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); form.current!.requestSubmit(); } }}
                onInput={(e) => { const el = e.currentTarget; if (el.textContent === "") el.replaceChildren(); write(p, (el.textContent ?? "").replace(/\s+/g, " ")); }} />{stop}</span>
            );
            // The hidden copy gives the gap its width. The real field lies on top.
            return (
              <span key={p.name} className="letter__keep"><span className="letter__gap" data-empty={!v || undefined}>
                <span aria-hidden="true">{v || p.placeholder}</span>
                {p.options
                  ? <select {...common} onChange={(e) => write(p, e.target.value)}><option value="" disabled>{p.placeholder}</option>{p.options.map((o) => <option key={o}>{o}</option>)}</select>
                  : <input {...common} type={p.type ?? "text"} autoComplete={p.autoComplete ?? "off"} spellCheck={false} maxLength={80} placeholder={p.placeholder} onChange={(e) => write(p, e.target.value)} />}
              </span>{stop}</span>
            );
          })}
        </p>
      </div>
      <div className="letter__foot">
        <p id={wrongId} role="alert">{wrong?.says}</p>
        {state !== "sent" && <button type="submit" aria-disabled={state === "sending"}>{state === "sending" ? "Sending" : action}</button>}
      </div>
    </form>
  );
}
