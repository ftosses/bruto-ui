import { createRoot } from "react-dom/client";
import "./tokens.css";
import { Overlap } from "../components/overlap/overlap";
import "./demo.css";

const title = new URLSearchParams(location.search).get("t")?.split(",") ?? ["Objects", "at home"];
createRoot(document.getElementById("root")!).render(
  <Overlap title={title} photos={[
    { src: "/photos/chair.jpg", alt: "Red chair", ink: "#00f" },
    { src: "/photos/candle.jpg", alt: "Folded candle", ink: "#ffd91a" },
    { src: "/photos/table.jpg", alt: "White table with a yellow ball", ink: "#00f" },
    { src: "/photos/stairs.jpg", alt: "Pink stairs", ink: "#c81e00" },
    { src: "/photos/stones.jpg", alt: "Three stones", ink: "#00f" },
  ]} />,
);
