"use client";

// Receipt, from Bruto UI. https://brutoui.space
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState, type FormEvent, type ComponentPropsWithoutRef } from "react";
import "./receipt.css";

export type ReceiptItem = {
  id: string;
  label: string;
  price: number;
  /** Small line under the name on the receipt. */ note?: string;
};
export type ReceiptProps = {
  items: ReceiptItem[];
  /** Question over the list. */
  title: string;
  /** Printed at the top of the paper. */
  from: string;
  currency?: string;
  locale?: string;
  /** Picked from the start. */
  picked?: string[];
  action: string;
  onSend: (picked: ReceiptItem[], total: number) => void;
} & Omit<ComponentPropsWithoutRef<"form">, "title" | "action" | "onSubmit" | "children">;
/** Paper comes out in jerks, one line of print at a time. */
const jerks = (n: number) => (t: number) => Math.ceil(t * n) / n;

export function Receipt({
  items,
  title,
  from,
  currency = "USD",
  locale = "en-US",
  picked: start = [],
  action,
  onSend,
  className,
  ...rest
}: ReceiptProps) {
  const still = useReducedMotion() ?? false;
  const [picked, setPicked] = useState(() => [...new Set(start)]);
  const money = (n: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    }).format(n);
  const lines = picked.flatMap((id) => items.find((i) => i.id === id) ?? []);
  // In cents: 0.1 + 0.2 has no place on a bill.
  const total = lines.reduce((n, i) => n + Math.round(i.price * 100), 0) / 100;
  const flip = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const send = (e: FormEvent) => {
    e.preventDefault();
    if (lines.length) onSend(lines, total);
  };

  return (
    <form {...rest} className={["receipt", className].filter(Boolean).join(" ")} onSubmit={send}>
      <fieldset className="receipt__list">
        <legend>{title}</legend>
        {items.map((it) => (
          <label key={it.id} className="receipt__pick">
            <input type="checkbox" checked={picked.includes(it.id)} onChange={() => flip(it.id)} />
            <span>{it.label}</span>
            <span className="receipt__price">{money(it.price)}</span>
          </label>
        ))}
      </fieldset>
      <div className="receipt__out">
        <div className="receipt__paper">
          <p className="receipt__from">{from}</p>
          <ul>
            <AnimatePresence initial={false}>
              {lines.map((it) => (
                <motion.li
                  key={it.id}
                  initial={still ? false : { height: 0 }}
                  animate={{ height: "auto" }}
                  exit={{ height: 0 }}
                  transition={still ? { duration: 0 } : { duration: 0.42, ease: jerks(6) }}
                >
                  <div>
                    <span>
                      {it.label}
                      {it.note && <small>{it.note}</small>}
                    </span>
                    <span>{money(it.price)}</span>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <p className="receipt__total">
            <span>Total</span>
            <output>{money(total)}</output>
          </p>
          <button type="submit" disabled={!lines.length}>
            {action}
          </button>
        </div>
      </div>
    </form>
  );
}
