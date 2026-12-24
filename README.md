# Bruto UI

A library of brutalist website components for portfolios and studios. Start from one, then keep designing.

[![CI](https://img.shields.io/github/actions/workflow/status/ftosses/bruto-ui/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/ftosses/bruto-ui/actions) ![React 19](https://img.shields.io/badge/React-19-111111?style=flat-square)

[![A pile of photos being thrown around the screen](.github/pile.gif)](https://brutoui.space)

**[Throw the photos yourself](https://brutoui.space)**

## Components

<table>
<tr>
<td width="50%" valign="top"><a href="#stretch"><img src=".github/stretch.jpg" alt="A full-screen menu. The word closest to the pointer gets taller." width="100%"></a><br><b>Stretch</b> · Menu<br><sub>A full-screen menu. The word closest to the pointer gets taller.</sub></td>
<td width="50%" valign="top"><a href="#corners"><img src=".github/corners.jpg" alt="Four photos that grow as you get closer, then move to the corners." width="100%"></a><br><b>Corners</b> · Menu<br><sub>Four photos that grow as you get closer, then move to the corners.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="#overlap"><img src=".github/overlap.jpg" alt="A photo that follows the pointer. The letters change colour where it touches them." width="100%"></a><br><b>Overlap</b> · Hero<br><sub>A photo that follows the pointer. The letters change colour where it touches them.</sub></td>
<td width="50%" valign="top"><a href="#dots"><img src=".github/dots.jpg" alt="Any photo in dots of one colour. Change src and one photo turns into the next." width="100%"></a><br><b>Dots</b> · Image<br><sub>Any photo in dots of one colour. Change src and one photo turns into the next.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="#pile"><img src=".github/pile.jpg" alt="A pile of photos you can grab, throw and tidy up." width="100%"></a><br><b>Pile</b> · Gallery<br><sub>A pile of photos you can grab, throw and tidy up.</sub></td>
<td width="50%" valign="top"><a href="#freeze"><img src=".github/freeze.jpg" alt="Drag a photo and it leaves copies behind." width="100%"></a><br><b>Freeze</b> · Gallery<br><sub>Drag a photo and it leaves copies behind.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="#drawers"><img src=".github/drawers.jpg" alt="A project list where every row opens like a drawer." width="100%"></a><br><b>Drawers</b> · List<br><sub>A project list where every row opens like a drawer.</sub></td>
<td width="50%" valign="top"><a href="#receipt"><img src=".github/receipt.jpg" alt="Pick what you need and it prints a receipt with the total." width="100%"></a><br><b>Receipt</b> · Prices<br><sub>Pick what you need and it prints a receipt with the total.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="#letter"><img src=".github/letter.jpg" alt="A contact form that is one sentence. It always fits the page." width="100%"></a><br><b>Letter</b> · Form<br><sub>A contact form that is one sentence. It always fits the page.</sub></td>
<td width="50%" valign="top"><a href="#clock"><img src=".github/clock.jpg" alt="The time at your place. The page goes dark when you close." width="100%"></a><br><b>Clock</b> · Footer<br><sub>The time at your place. The page goes dark when you close.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="#knock"><img src=".github/knock.jpg" alt="A giant word. Hit the letters and they find their way home." width="100%"></a><br><b>Knock</b> · Footer<br><sub>A giant word. Hit the letters and they find their way home.</sub></td>
<td width="50%" valign="top"><a href="#press"><img src=".github/press.jpg" alt="A project page. The name fills the screen, then the photos press it into a header." width="100%"></a><br><b>Press</b> · Project page<br><sub>A project page. The name fills the screen, then the photos press it into a header.</sub></td>
</tr>
</table>

These twelve are free. There are 68 more, and a whole portfolio website: [see them all](https://brutoui.space/pricing).

## Install

You need React 19.

```bash
npx bruto-ui add press
```

Change `press` for any other name. To see them all: `npx bruto-ui list`. To let your coding agent do it, open [brutoui.space](https://brutoui.space), pick a component and press **Copy prompt**.

If you prefer [shadcn](https://ui.shadcn.com/docs/installation): `npx shadcn@latest add ftosses/bruto-ui/press`.

By hand, copy the folder of the one you want from [`components`](components) and install Motion with `npm install motion`. Freeze, Letter and Clock work without it.

Then set your colours and your typeface in your CSS:

```css
:root {
  --bruto-paper: #fff;
  --bruto-ink: #000;
  --bruto-link: #00f;
  --bruto-font: "Your typeface", sans-serif;
  --bruto-size: 18px;
}
```

Every option is explained at the top of each file. All the components also take `className`, `style` and any other attribute of their main element, like `id` or `data-*`.

## Pile

Use it with your own photos:

```tsx
import { Pile } from "@/components/pile/pile";

const photo = (src: string) => (
  <img src={src} alt="" draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
);

// Keep the list outside your component, so the pile isn't laid out again on every render.
const work = [
  { id: "poster", label: "Poster for a show", ratio: 0.8, content: photo("/poster.jpg") },
  { id: "chair", label: "Red chair", ratio: 1.2, content: photo("/chair.jpg") },
];

export default function Work() {
  return <Pile label="Selected work" items={work} float />;
}
```

A card can hold anything you can draw on a page, as long as it has no links or buttons inside: the whole card is a button.

### What it does

- **Drag or throw** a card. Hold it by a corner and it turns.
- **Click** a card to see it big. Click again or press Escape to put it back.
- **Keyboard:** Tab to a card, Enter to open it, arrows to move it, Shift for bigger steps.
- **Next** and **Tidy up** show every card without dragging.
- **Touch:** swiping up or down still scrolls the page.
- **Reduced motion:** cards change place at once, with no travel.

### Options

| Prop | Default | |
|---|---|---|
| `items` | | `id`, `label`, `content`, and optional `size` and `ratio` |
| `label` | | Names the pile for screen readers |
| `under` | | Sits under the cards: a title, a wordmark |
| `float` | `false` | The cards drift a little |
| `entrance` | `"throw"` | `"throw"` from below, or `"drop"` from above |
| `seed` | `1` | Changes how the cards land |
| `wait` | `0` | Seconds before the first card comes in |
| `ready` | `true` | `false` holds the entrance, for instance until photos load |
| `cleared` | `false` | `true` sends the cards off the screen |
| `free` | `false` | Touch grabs in any direction. Only for pages that don't scroll |
| `head` | `0` | Pixels to keep clear at the top, for a header |

`size` is the card's width as a share of the stage's shorter side (0.5). `ratio` is width divided by height (0.8).

### Make it yours

The code is in your project, so change anything. For the basics, set these in your CSS:

```css
.pile {
  --pile-height: 80svh;
  --bruto-link: #00f; /* buttons and focus */
  --bruto-size: 18px; /* button text */
}
```

## Knock

```tsx
import { Knock } from "@/components/knock/knock";

export default function Footer() {
  return <Knock text="Hello" />;
}
```

The word fills the width of whatever it is in, in the font of your page. Swipe through the letters, or click to make them jump. Short words work best.

| Prop | Default | |
|---|---|---|
| `text` | | The word |
| `as` | `"p"` | The tag: `"p"`, `"h1"`, `"h2"` or `"div"` |
| `force` | `1` | How hard the pointer hits |
| `spring` | `1` | How fast the letters go home. Lower is lazier |

Screen readers get the plain word. With reduced motion, the letters stay still.

## Stretch

A full-screen menu. The word closest to the pointer gets taller. [Code](components/stretch)

```tsx
import { Stretch } from "@/components/stretch/stretch";

<Stretch label="Main" current="/work" items={[
  { href: "/work", label: "Work" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
]} />
```

In your CSS: `--stretch-gap`, `--stretch-height`.

## Corners

Four photos that grow as you get closer, then move to the corners. [Code](components/corners)

```tsx
import { Corners } from "@/components/corners/corners";

<Corners open current="/" items={[
  { href: "/chairs", label: "Chairs", image: "/chair.jpg" },
  { href: "/tables", label: "Tables", image: "/table.jpg" },
  { href: "/about", label: "About", image: "/studio.jpg" },
  { href: "/contact", label: "Contact", image: "/door.jpg", ink: "#fff" },
]} />
```

In your CSS: `--corners-paper`.

## Overlap

A photo that follows the pointer. The letters change colour where it touches them. [Code](components/overlap)

```tsx
import { Overlap } from "@/components/overlap/overlap";

<Overlap title={["Objects", "at home"]} photos={[
  { src: "/chair.jpg", alt: "Red chair", ink: "#00f" },
  { src: "/candle.jpg", alt: "Folded candle", ink: "#ffd91a" },
]} />
```

In your CSS: `--overlap-height`.

## Dots

Any photo in dots of one colour. Change src and one photo turns into the next. [Code](components/dots)

```tsx
import { Dots } from "@/components/dots/dots";

<div style={{ height: "80vh" }}>
  <Dots src="/chair.jpg" alt="Red chair" ink="#00f" gap={9} />
</div>
```

In your CSS: `--dots-height`.

## Freeze

Drag a photo and it leaves copies behind. [Code](components/freeze)

```tsx
import { Freeze } from "@/components/freeze/freeze";

<Freeze label="Photos" gap={16} photos={[
  { src: "/chair.jpg", alt: "Red chair", ratio: 0.8 },
  { src: "/table.jpg", alt: "White table", ratio: 1.3 },
]} />
```

In your CSS: `--freeze-height`.

## Drawers

A project list where every row opens like a drawer. [Code](components/drawers)

```tsx
import { Drawers } from "@/components/drawers/drawers";

<Drawers label="Projects" ratio={1.5} items={[
  { href: "/chair", label: "Chair", note: "Painted beech", end: "2026", image: "/chair.jpg" },
  { href: "/table", label: "Table", note: "Steel, rubber", end: "2025", image: "/table.jpg" },
]} />
```

In your CSS: `--drawers-height`.

## Receipt

Pick what you need and it prints a receipt with the total. [Code](components/receipt)

```tsx
import { Receipt } from "@/components/receipt/receipt";

<Receipt title="What do you need?" from="Your studio" action="Send this"
  onSend={(picked, total) => console.log(picked, total)}
  items={[
    { id: "site", label: "Website", price: 2400, note: "Up to five pages" },
    { id: "logo", label: "Logo", price: 900 },
  ]} />
```

In your CSS: `--receipt-colour`, `--receipt-height`.

## Letter

A contact form that is one sentence. It always fits the page. [Code](components/letter)

```tsx
import { Letter } from "@/components/letter/letter";

<Letter
  parts={[
    "Hi, I’m ", { name: "name", label: "Your name", placeholder: "your name" },
    ". I need ", { name: "need", label: "What you need", placeholder: "a website", long: true },
    ". Write to me at ", { name: "email", label: "Your email", placeholder: "you@example.com", type: "email" }, ".",
  ]}
  thanks={(d) => `Thanks, ${d.name}. Talk soon.`}
  onSend={async (d) => {
    const r = await fetch("/api/contact", { method: "POST", body: JSON.stringify(d) });
    if (!r.ok) throw new Error();
  }} />
```

In your CSS: `--letter-height`.

## Clock

The time at your place. The page goes dark when you close. [Code](components/clock)

```tsx
import { Clock } from "@/components/clock/clock";

<Clock place="Buenos Aires" zone="America/Argentina/Buenos_Aires" days={[1, 2, 3, 4, 5]} from={10} to={18}>
  <a href="mailto:hello@example.com">hello@example.com</a>
</Clock>
```

In your CSS: `--clock-day`, `--clock-day-ink`, `--clock-height`, `--clock-night`, `--clock-night-ink`.

## Press

A project page. The name fills the screen, then the photos press it into a header. [Code](components/press)

```tsx
import { Press } from "@/components/press/press";

<Press
  title="Chair"
  facts={["Furniture", "2026"]}
  intro="A chair for people who never sit still."
  photos={[
    { src: "/chair.jpg", alt: "Red wooden chair", ratio: 16 / 9 },
    { src: "/table.jpg", alt: "White table", ratio: 1, half: true },
    { src: "/stairs.jpg", alt: "Pink stairs", ratio: 1, half: true },
  ]}
  next={{ label: "Stones", href: "/stones" }} />
```

Add `legible` and the name gets smaller instead of flatter once it reaches its normal proportions, so it stays easy to read as a header.

## Run the demo

```bash
npm install && npm run dev
```

## Something missing or broken?

[Open an issue](https://github.com/ftosses/bruto-ui/issues/new/choose). To change the code, read [how to contribute](CONTRIBUTING.md).

## Licence

Use every component for free, forever, in personal and client work. You can change the code as much as you want. What you can't do is sell or republish the components on their own, or inside another library or template: [the licence](components/LICENSE.md) is short. Pile, Knock and the installer are [MIT](LICENSE). The demo typeface is Inter Tight, under the [Open Font License](demo/fonts/OFL.txt). The demo photos, the name and the logo are not part of the licence.

Made by [@ftosses](https://x.com/ftosses).
