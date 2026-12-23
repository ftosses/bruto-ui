import { createRoot } from "react-dom/client";
import "./tokens.css";
import { Receipt } from "../components/receipt/receipt";
import "./demo.css";

const cafe = new URLSearchParams(location.search).has("cafe");
if (cafe) document.documentElement.style.setProperty("--receipt-colour", "#e5310f");
createRoot(document.getElementById("root")!).render(cafe
  ? <Receipt title="What are you having?" from={"Corner Café\nTable 4"} action="Order" onSend={() => {}} items={[
    { id: "coffee", label: "Coffee", price: 3.5, note: "Double, no sugar" }, { id: "juice", label: "Orange juice", price: 4.2 }, { id: "toast", label: "Toast", price: 5, note: "Butter and jam" }, { id: "eggs", label: "Two eggs", price: 6.8 }, { id: "cake", label: "Lemon cake", price: 5.5, note: "Last slice" }]} />
  : <Receipt title="What do you need?" from={"Studio Bruto\nThis is an estimate"} action="Send this" onSend={() => {}} items={[
    { id: "site", label: "Website", price: 2400, note: "Up to five pages" }, { id: "logo", label: "Logo", price: 900, note: "Three rounds" }, { id: "photos", label: "Photos", price: 650, note: "One day" }, { id: "words", label: "Words", price: 480, note: "Every page" }, { id: "care", label: "Care", price: 120, note: "Per month" }]} />);
