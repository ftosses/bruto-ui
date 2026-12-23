import { createRoot } from "react-dom/client";
import "./tokens.css";
import { Clock } from "../components/clock/clock";
import "./demo.css";

const tokyo = new URLSearchParams(location.search).has("tokyo");
if (tokyo) for (const [k, v] of [["day", "#ffd91a"], ["night", "#00f"]]) document.documentElement.style.setProperty(`--clock-${k}`, v);
createRoot(document.getElementById("root")!).render(
  tokyo ? <Clock place="Tokyo" zone="Asia/Tokyo" from={11} to={20} days={[0, 1, 2, 3, 4, 5, 6]}><a href="mailto:hello@example.com">hello@example.com</a></Clock>
    : <Clock place="Buenos Aires" zone="America/Argentina/Buenos_Aires"><a href="mailto:hello@example.com">hello@example.com</a></Clock>,
);
