# Joule Design Lab

A local workspace for comparing eight different directions for the Joule website.
It's separate from the live Joule site and from the personal website. Nothing here is deployed.

## Launch

You need Python 3 and nothing else.

```
cd joule-design-lab
python serve.py
```

Then open <http://localhost:8010/>. To use another port, run `python serve.py 9000`. To open the browser automatically, run `python serve.py --open`.

The server sends no-cache headers, so a normal reload shows any edits. Opening `index.html` straight from disk won't work, because the prototypes use ES modules.

## Using the Lab

- **Gallery** shows every direction as a card. Click a card to preview it.
- **Preview** shows the prototype in a frame.
  - Switch prototypes from the list on the left, with ‹ ›, or with the ← → keys.
  - Choose Desktop, Tablet (834 × 1112) or Mobile (390 × 844).
  - **Full screen** hides the Lab. Esc, or the floating “← Lab” handle, brings it back.
  - **Open ↗** opens the prototype in its own tab.
- **Evaluation drawer** (✎ or E):
  - Favourite a prototype.
  - Give it an overall rating, and rate ten aspects from 1 to 5 stars. Clicking the same star again clears it.
  - Write notes and tag each one Like, Dislike or Idea, plus an aspect.
- **Compare** puts every rating and note side by side.
- **Export** saves your evaluations as a JSON file. **Import** merges a saved file back in.

| Key | Action |
| --- | --- |
| ← → | Previous or next prototype |
| F | Full screen |
| 1, 2, 3 | Desktop, tablet, mobile |
| E | Evaluation drawer |
| S | Favourite |
| R | Reload the prototype |
| Ctrl/Cmd + Enter | Add a note |

Your evaluations live in this browser's `localStorage` under the key `jouleDesignLab.v1`. If you change browsers or clear site data, they're gone, so export a copy now and then.

## The eight directions

| # | Folder | Direction |
| --- | --- | --- |
| 1 | `01-minimal` | Pure Minimalism: white space, large type, a sticky research story, a bento grid |
| 2 | `02-digital` | Digital Experience: a WebGL particle field that morphs between shapes, a custom cursor, hold-to-charge, optional sound |
| 3 | `03-ecosystem` | Energy Ecosystem: a live home energy map, a 24-hour chart you can scrub, an outage scenario, a backup estimator |
| 4 | `04-luxury` | Luxury Technology: the jewel as an object, a concept panel you drag to rotate (with finishes), serif type, a split-panel menu |
| 5 | `05-scientific` | Scientific Precision: solar position, a module I–V curve, a tilt/direction yield map, an energy-unit converter |
| 6 | `06-everyday` | Everyday Energy: warm neutrals, an illustrated house through the day, a rough estimate, FAQs, a floating dock |
| 7 | `07-experimental` | Experimental: vertical scrolling moves sideways through one day, and you navigate by dragging the sun across a dial |
| 8 | `08-free` | One Joule: one line draws itself as you scroll, following a joule from the sun to a lamp |

All numbers shown in the prototypes come from simple, labelled models. None of them describes a Joule product.

## Structure

```
index.html            Lab shell
lab/                  Lab code (lab.js, lab.css), registry (prototypes.js), thumbnails
prototypes/<id>/      Each prototype: index.html, style.css, main.js
shared/brand/         Original jewel and concept #6 wordmark, palette (brand.css)
shared/art/           Illustrations of the four parts of the system
shared/js/kit.js      Shared helpers: reveal, scroll progress, frame loop, energy model, optional sound
serve.py              Local server
```

## Adding a prototype

1. Create `prototypes/09-something/index.html`. Copying an existing folder is the quickest start.
2. Link `../../shared/brand/brand.css`. Import what you need from `../../shared/js/kit.js`.
3. Add an entry to `PROTOTYPES` in `lab/prototypes.js`, with an id, number, name, inspiration, summary, keywords, swatch and ink.
4. Optional: add a thumbnail at `lab/thumbs/09-something.jpg`, about 800 × 500 and showing the top of the page. Without one, the card shows the swatch.

The Lab adds the new prototype to the gallery, the preview list and the compare table.

## Brand assets

- The jewel is the original artwork, copied from the Joule site.
- The wordmark is the original concept #6 artwork, taken pixel for pixel from `JOULE Futuristic Wordmark.png`.
  - It's stored as an alpha mask (`wordmark-mask.webp`), so CSS can recolour it.
  - `wordmark-ink.png` and `wordmark-porcelain.png` are ready-coloured copies.
