import { createRoot } from "react-dom/client";
import "./tokens.css";
import { Knock } from "../components/knock/knock";
import "./demo.css";
import "./new.css";

const word = new URLSearchParams(location.search).get("w") ?? "Hello";
createRoot(document.getElementById("root")!).render(
  <footer className="end">
    <div className="end__top">{word === "404" ? <><p>This page is not here</p><p><a href="/knock.html">Go home</a></p></> : <><p>Studio for chairs,<br />tables and stairs</p><p><a href="mailto:hello@example.com">hello@example.com</a></p><p>Open Monday to Friday<br />10 to 18</p></>}</div>
    <Knock text={word} />
  </footer>,
);
