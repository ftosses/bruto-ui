import { useLayoutEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./tokens.css";
import { Press, type PressPhoto } from "../components/press/press";
import "./demo.css";

const wide = (n: string, alt: string, caption: string): PressPhoto => ({ src: `/photos/${n}-wide.jpg`, alt, caption, ratio: 16 / 9 });
const half = (n: string, alt: string, caption: string): PressPhoto => ({ src: `/photos/${n}.jpg`, alt, caption, ratio: 1, half: true });
const work = [
  { id: "chair", title: "Chair", facts: ["Furniture", "2026"], intro: "A chair for people who never sit still. Painted beech, six parts, no screws.",
    photos: [wide("chair", "Red wooden chair", "Painted beech"), half("table", "White table with a yellow ball", "With its table"), half("stairs", "Pink stairs that go nowhere", "First study"), wide("table", "White table with a yellow ball", "The whole set")] },
  { id: "stones", title: "Stones", facts: ["Exhibition", "2025"], intro: "Three stones, found on three different days. We only had to stack them.",
    photos: [wide("stones", "Three stones, one on top of the other", "Found"), half("bowl", "Black bowl with an egg", "Room two"), half("ring", "Black ring leaning on a cube", "Room three"), wide("links", "Three chain links: blue, black and white", "On the way out")] },
];

// press.html?name=Any+words to try a name.
const name = new URLSearchParams(location.search).get("name");
if (name) work[0].title = name;

function Demo() {
  const find = () => Math.max(0, work.findIndex((w) => `#${w.id}` === location.hash));
  const [i, set] = useState(find);
  useLayoutEffect(() => { const pop = () => set(find()); addEventListener("popstate", pop); return () => removeEventListener("popstate", pop); }, []);
  useLayoutEffect(() => { scrollTo(0, 0); }, [i]);
  const { id, ...p } = work[i], n = work[(i + 1) % work.length];
  return <main><Press key={id} {...p} next={{ label: n.title, href: `#${n.id}` }} onNext={(x) => { history.pushState(null, "", x.href); set(find()); }} /></main>;
}
createRoot(document.getElementById("root")!).render(<Demo />);
