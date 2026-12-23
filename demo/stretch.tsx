import { useState } from "react";
import { createRoot } from "react-dom/client";
import "./tokens.css";
import { Stretch } from "../components/stretch/stretch";
import "./demo.css";

const q = new URLSearchParams(location.search);
for (const k of ["paper", "ink", "link"]) if (q.has(k)) document.documentElement.style.setProperty(`--bruto-${k}`, q.get(k));
const items = (q.get("w")?.split(",") ?? ["Work", "About", "Shop", "Contact"]).map((label) => ({ label, href: `#${label.toLowerCase()}` }));
function Demo() {
  const [at, setAt] = useState(location.hash);
  return <Stretch label="Main" items={items} current={at} onGo={(i) => { history.replaceState(null, "", i.href); setAt(i.href); }} />;
}
createRoot(document.getElementById("root")!).render(<Demo />);
