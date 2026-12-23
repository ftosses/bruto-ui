import { createRoot } from "react-dom/client";
import "./tokens.css";
import { Freeze } from "../components/freeze/freeze";
import "./demo.css";

const photos = [["chair", "Red chair", 0.8], ["candle", "Folded candle", 0.74], ["links", "Three chain links", 1], ["stairs", "Pink stairs", 0.92], ["table", "White table with a yellow ball", 1.3], ["stones", "Three stones", 0.8]]
  .map(([n, alt, ratio]) => ({ src: `/photos/${n}.jpg`, alt: String(alt), ratio: Number(ratio) }));
createRoot(document.getElementById("root")!).render(<Freeze label="Photos" photos={photos} />);
