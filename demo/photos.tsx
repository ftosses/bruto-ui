import type { PileItem } from "../components/pile/pile";
import "./photos.css";

const photo = (name: string, label: string, size: number, ratio: number, zoom = 1.4): PileItem => ({
  id: name, label, size, ratio, content: <div className="photo" style={{ "--zoom": zoom } as React.CSSProperties}><img src={`/photos/${name}.jpg`} alt="" draggable={false} /></div>,
});
export const photos = [
  photo("candle", "White candle, folded like paper", 0.5, 0.74, 1.35),
  photo("ring", "Black ring leaning on a cube", 0.5, 1.24, 1.45),
  photo("table", "White table with a yellow ball", 0.52, 1.3, 1.4),
  photo("stones", "Three stones, one on top of the other", 0.46, 0.8, 1.45),
  photo("stairs", "Pink stairs that go nowhere", 0.46, 0.92, 1.35),
  photo("bowl", "Black bowl with an egg", 0.46, 1.1, 1.6),
  photo("links", "Three chain links: blue, black and white", 0.46, 1, 1.4),
  photo("chair", "Red chair", 0.52, 0.8, 1.45),
];
