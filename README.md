# Bruto UI

Website components with taste. Start from one, then keep designing.

[![CI](https://img.shields.io/github/actions/workflow/status/ftosses/bruto-ui/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/ftosses/bruto-ui/actions) [![Licence: MIT](https://img.shields.io/badge/licence-MIT-111111?style=flat-square)](LICENSE) ![React 19](https://img.shields.io/badge/React-19-111111?style=flat-square)

[![A pile of photos being thrown around the screen](.github/pile.gif)](https://brutoui.space)

**[Throw the photos yourself](https://brutoui.space)**

## Components

<table>
<tr>
<td width="50%" valign="top"><img src=".github/pile.gif" alt="A pile of photos being thrown around" width="100%"><br><b><a href="components/pile">Pile</a></b> <sup>Free</sup><br><sub>Photos you can grab, throw and tidy up.</sub></td>
<td width="50%" valign="top"><img src=".github/knock.gif" alt="The pointer hits the letters of a giant word and they bounce back" width="100%"><br><b><a href="components/knock">Knock</a></b> <sup>Free</sup><br><sub>A word as wide as the page. Hit the letters and they find their way home.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src=".github/corners.gif" alt="Four photos fill the screen and grow as the pointer gets closer" width="100%"><br><b>Corners</b> <sup>Paid, coming soon</sup><br><sub>A menu made of four photos that grow as you get closer.</sub></td>
<td width="50%" valign="top"><img src=".github/drawers.gif" alt="Rows of a project list open one by one like drawers" width="100%"><br><b>Drawers</b> <sup>Paid, coming soon</sup><br><sub>A project list where every row opens like a drawer.</sub></td>
</tr>
</table>

Pile and Knock are free and their code is in this repo. Corners and Drawers are part of the paid library: you pay once. The first 100 people on [the waitlist](https://brutoui.space) get the founder price.

More free ones will land here. Star the repo to find it again.

## Install

You need React 19. If your project uses [shadcn](https://ui.shadcn.com/docs/installation):

```bash
npx shadcn@latest add ftosses/bruto-ui/pile
npx shadcn@latest add ftosses/bruto-ui/knock
```

If it doesn't, copy the folder of the one you want from [`components`](components) and install Motion:

```bash
npm install motion
```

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

## Run the demo

```bash
npm install && npm run dev
```

## Something missing or broken?

[Open an issue](https://github.com/ftosses/bruto-ui/issues/new/choose). To change the code, read [how to contribute](CONTRIBUTING.md).

## Licence

The code in this repo is [MIT](LICENSE): use it in personal and client work, paid or not. The demo typeface is Inter Tight, under the [Open Font License](demo/fonts/OFL.txt). The demo photos, the name and the logo are not part of the licence.

Made by [@ftosses](https://x.com/ftosses).
