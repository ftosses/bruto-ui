import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./tokens.css";
import { Corners, type Corner } from "../components/corners/corners";
import "./demo.css";

const items: [Corner, Corner, Corner, Corner] = [
  { href: "#chairs", label: "Chairs", image: "/photos/chair-wide.jpg" },
  { href: "#tables", label: "Tables", image: "/photos/table-wide.jpg" },
  { href: "#about", label: "About", image: "/photos/stones-wide.jpg" },
  { href: "#contact", label: "Contact", image: "/photos/links-wide.jpg" },
];
const text: Record<string, string> = {
  "#chairs": "We make one chair. It is red. People ask for other colours and we listen politely.",
  "#tables": "Long, white and slightly too tall. The ball is not included.",
  "#about": "Three people in a former tyre shop. Nobody remembers who had the idea.",
  "#contact": "Write to hello@example.com. We answer on Thursdays.",
};

function App() {
  const [at, setAt] = useState(location.hash);
  const title = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  useEffect(() => { const f = () => setAt(location.hash); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  const here = items.find((i) => i.href === at);
  useEffect(() => { if (moved.current) title.current?.focus({ preventScroll: true }); moved.current = true; }, [at]);
  return (
    <>
      {!here && <h1 className="sr">A furniture shop</h1>}
      <Corners items={items} open={!here} current={here?.href} paper="transparent" onGo={(i) => { history.pushState(null, "", i.href); setAt(i.href); }} />
      {here && <main className="room"><img src={here.image} alt="" /><div><h1 className="sr" tabIndex={-1} ref={title}>{here.label}</h1><p>{text[here.href]}</p><p><a href="#">Back to the start</a></p></div></main>}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
