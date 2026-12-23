import { createRoot } from "react-dom/client";
import "./tokens.css";
import { Drawers } from "../components/drawers/drawers";
import "./demo.css";

// Landscape photos on a wide screen, square ones on a phone.
const wide = matchMedia("(min-aspect-ratio: 1/1)").matches;
const row = (name: string, label: string, note: string, end: string) => ({ href: `#${name}`, label, note, end, image: `/photos/${name}${wide ? "-land" : ""}.jpg` });
createRoot(document.getElementById("root")!).render(
  <><h1 className="sr">Objects</h1><Drawers label="Objects" ratio={wide ? 1.5 : 1} items={[
    row("chair", "Chair", "Painted beech", "2026"),
    row("stones", "Three stones", "Found", "2026"),
    row("table", "Table with ball", "Steel, rubber", "2025"),
    row("ring", "Ring, leaning", "Lacquer, plaster", "2025"),
    row("stairs", "Stairs to nowhere", "Pigmented plaster", "2024"),
    row("candle", "Folded candle", "Wax", "2022"),
  ]} /></>,
);
