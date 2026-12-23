import { createRoot } from "react-dom/client";
import "./tokens.css";
import { Letter } from "../components/letter/letter";
import "./demo.css";

const table = new URLSearchParams(location.search).has("table");
const wait = () => new Promise<void>((r) => setTimeout(r, 300));
createRoot(document.getElementById("root")!).render(table
  ? <Letter action="Book" onSend={wait} thanks={(d) => `See you ${d.day}, ${d.name}.`} parts={["A table for ", { name: "people", label: "How many people", placeholder: "two", options: ["two", "three", "four", "six"] }, " on ", { name: "day", label: "Day", placeholder: "Friday", options: ["Thursday", "Friday", "Saturday"] }, ". My name is ", { name: "name", label: "Your name", placeholder: "Ana", autoComplete: "given-name" }, "."]} />
  : <Letter onSend={wait} thanks={(d) => `Thanks, ${d.name}. Talk soon.`} parts={["Hi, I’m ", { name: "name", label: "Your name", placeholder: "your name", autoComplete: "name" }, ". I need ", { name: "need", label: "What you need", placeholder: "a website", long: true }, ". Write to me at ", { name: "email", label: "Your email", placeholder: "you@example.com", type: "email", autoComplete: "email" }, "."]} />);
