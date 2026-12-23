import { useState } from "react";
import { createRoot } from "react-dom/client";
import "./tokens.css";
import { Dots } from "../components/dots/dots";
import "./demo.css";
import "./new.css";

const photos = [["chair-land", "Red chair"], ["stones-land", "Three stones"], ["stairs-land", "Pink stairs"], ["candle-land", "Folded candle"], ["ring-land", "Ring on a cube"], ["table-land", "Table with a ball"]];
const inks = [["Blue", "#00f"], ["Red", "#ff3d1f"], ["Black", "#000"]];
const sizes = new URLSearchParams(location.search).has("sizes");
function Demo() {
  const [gap, setGap] = useState(9);
  const [i, setI] = useState(0);
  const [ink, setInk] = useState(0);
  return (
    <main className="print">
      <Dots src={`/photos/${photos[i][0]}.jpg`} alt={photos[i][1]} ink={inks[ink][1]} gap={gap} />
      <div className="print__bar" style={{ color: inks[ink][1] }}>
        <button type="button" onClick={() => setI((i + 1) % photos.length)}>Next</button>
        {sizes ? [["Fine", 6], ["Medium", 9], ["Large", 16], ["Huge", 28]].map(([name, g]) => <button key={name} type="button" aria-pressed={g === gap} onClick={() => setGap(g as number)}>{name}</button>) : inks.map(([name], k) => <button key={name} type="button" aria-pressed={k === ink} onClick={() => setInk(k)}>{name}</button>)}
      </div>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<Demo />);
