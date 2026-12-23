import { createRoot } from "react-dom/client";
import "./tokens.css";
import { Pile } from "../components/pile/pile";
import { Knock } from "../components/knock/knock";
import { photos } from "./photos";
import "./demo.css";

createRoot(document.getElementById("root")!).render(
  <>
    <Pile label="Pile of photographs" items={photos} seed={5} float under={<h1 className="word">Bruto</h1>} />
    <footer className="end"><Knock text="Hello" /></footer>
  </>,
);
