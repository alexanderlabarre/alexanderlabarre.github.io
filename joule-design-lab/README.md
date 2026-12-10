# Joule Design Lab

A workspace for comparing twenty-four directions for the Joule website, in three generations.
It's separate from the live Joule site. It's published at <https://alexanderlabarre.github.io/joule-design-lab/> and can also be run locally.

## Launch

You need Python 3 and nothing else.

```
cd joule-design-lab
python serve.py
```

Then open <http://localhost:8010/>. To use another port, run `python serve.py 9000`. To open the browser automatically, run `python serve.py --open`.

The server sends no-cache headers, so a normal reload shows any edits. Opening `index.html` straight from disk won't work, because the prototypes use ES modules.

## Using the Lab

- **Gallery** shows every direction as a card, grouped by generation. The **All / Generation 1 / Generation 2** filter applies to the gallery, the ← → keys and the compare table. Click a card to preview it.
- **Preview** shows the prototype in a frame.
  - Switch prototypes from the list on the left, with ‹ ›, or with the ← → keys.
  - Choose Desktop, Tablet (834 × 1112) or Mobile (390 × 844).
  - **Full screen** hides the Lab. Esc, or the floating “← Lab” handle, brings it back.
  - **Open ↗** opens the prototype in its own tab.
- **Evaluation drawer** (✎ or E):
  - Favourite a prototype.
  - Give it an overall rating, and rate aspects from 1 to 5 stars. Clicking the same star again clears it.
  - There are two groups of aspects. The ten original ones, and eight Generation 2 criteria: brand prominence, hero simplicity, artistic identity, artwork quality, copywriting, passive interactivity, inertial scrolling and overall visual coherence. Both groups can be rated for every prototype, so the generations compare on the same terms. Generation 2 prototypes list the new criteria first.
  - Write notes and tag each one Like, Dislike or Idea, plus an aspect.
- **Compare** puts every rating and note side by side. It has:
  - a summary card for each generation (average overall, favourites, highest rated)
  - a column switch (all criteria, original, Generation 2)
  - **Side by side**, which shows any two prototypes, from either generation, live at desktop size
- **Export** saves your evaluations as a JSON file. **Import** merges a saved file back in. The format is unchanged: files exported before Generation 2 import cleanly. The new criteria use their own keys (`brandProm`, `heroSimple`, `artIdentity`, `artQuality`, `copy`, `passive`, `glide`, `coherence`), so they never overwrite older ratings.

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

## Generation 1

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

## Generation 2

These were built from feedback on Generation 1:

- a large, unmistakable brand
- a hero of seven words or fewer on one line
- real artwork instead of toy illustrations
- motion that works and never covers text
- a single estimator section

They share one foundation in `shared/g2/`.

| # | Folder | Direction |
| --- | --- | --- |
| 9 | `09-pure` | Pure Joule: the jewel and wordmark fill the opening frame, then glide into the navigation bar; one image opens to full width |
| 10 | `10-solar` | Solar Journey: the sun rises from behind the lockup and crosses the empty side of the page to sunset; the sky, text tone and shadows follow it |
| 11 | `11-motion` | Energy in Motion: one translucent aqua ribbon flows from the jewel through the gaps between sections |
| 12 | `12-one` | One Joule: a glowing packet leaves the margin to power each section's object; it links to the full story in prototype 8 |
| 13 | `13-warm` | Warm Minimalism: linen tones, arched windows, and a horizontal walk through the rooms of a concept home |
| 14 | `14-product` | Product First: the concept kit fills the opening frame; a pinned anatomy view adds callouts; every product is labelled as a concept |
| 15 | `15-canvas` | Living Canvas: full-window scenes whose depth follows the cursor or the phone's tilt; each scene opens through a growing window |
| 16 | `16-free` | Be the Sun: the opening frame is a live solar panel under glass, and your cursor is the sun |

### Shared foundation (`shared/g2/`)

| File | What it does |
| --- | --- |
| `core.js` | Preferences (theme, sound, motion), a single frame loop, pointer, helpers. Inertial scrolling: every wheel event glides with an exponential ease (time constant 140 ms). Touch stays native. Reduced motion turns the glide off. |
| `media.js` | One shared WebGL2 canvas for every `figure[data-media]`. Each image is a mesh that bends into a drum shape as scroll speed rises, then springs back flat when scrolling stops. Also handles the elastic reveal, internal parallax, cursor depth from a depth map, and focus pull. Offscreen images are skipped. Idle frames aren't redrawn. |
| `nav.js` | Top bar with blurred mega dropdowns showing imagery (real destinations only), a settings popover (light/dark, sound, motion) and a mobile sheet |
| `spy.js` | Left scrollspy. Dots fill with section progress; labels appear as the cursor approaches. On small screens it becomes a bottom pill with a section list. |
| `boot.js` | Starts everything. The loader leaves as soon as the hero images are decoded (1.4 s at most). |
| `demo.js` | The single "Calculate energy" demo, with an open formula, plus the shared footer |
| `sound.js` | Optional synthesized interface sounds, off by default |
| `test.html` | A bench for checking wheel glide and image curvature |

The artwork in `shared/art2/` is a set of computer-generated concept renders, path-traced in a separate local studio. They're labelled as concept renders wherever they appear.

All numbers shown in the prototypes come from simple, labelled models. None of them describes a Joule product.

## Generation 3

This generation is product first. Each page treats Joule as a company with a lineup ready to sell. The lineup is a panel, battery, Hub, lamp and plug, and every product has its own page. Copy is short, and the hero is cut off at the bottom so the next section shows. Scrolling glides, the image curvature is subtle, and no section is pinned. At most one demo appears per page.

| # | Folder | Direction |
| --- | --- | --- |
| 17 | `17-flagship` | Flagship: the lockup glides into the nav, then Joule Panel owns the first screen. Lineup tiles, the whole home and one estimate follow. |
| 18 | `18-lineup` | Lineup: all five products stand on one shelf in the first screen. Then one row per product, then three starting bundles. |
| 19 | `19-home` | Warm Home: a sunlit room with pulsing points on the products in it. The lockup sits on its own porcelain card. |
| 20 | `20-store` | Store: a shop-like home with a hero product, family filters, cards (the lamp card turns) and bundles. |
| 21 | `21-system` | System: the kit, then a diagram with the Hub at the centre and energy flowing to every product. Hover a product to trace it. |
| 22 | `22-night` | Night Studio: always dark. A soft light follows the cursor over the panel, and tiles glow where you point. |
| 23 | `23-blocks` | Color Blocks: a big lockup, then a bento in the brand colours where every block is a product. |
| 24 | `24-day` | A Day: chapters from morning to night. The page colour follows the hour as you scroll. |

`prototypes/products/?p=<slug>` is the shared product page. Its sections are hero, key facts, a scene, "works with" and a compare row. Every concept links to it.

### Shared layer (`shared/g3/`)

`g3.js` and `g3.css` sit on top of `shared/g2/` and add:
- product data
- tiles and buttons
- the logo handoff, where the hero lockup glides into the nav slot over exactly the distance it must rise
- cursor tilt, sprite turntables, float parallax
- product hotspots

The logo is always the canonical jewel and wordmark, uniformly scaled. Contrast is handled by layout (cards, backgrounds), never by transparency.

### Renders (`shared/art3/`)

New Blender renders (Cycles, AgX) come from a separate local studio. They include:
- cut-outs of each product with soft shadows
- a studio panel and a dark-studio panel
- a living room
- a terrace
- a lamp turntable sprite

The terrace is the weakest render, so it is used only beside the estimate.

### What is and isn't real

Prices, reviews, customers and certifications are left out. "Order" opens an email to connect.joule@gmail.com. The footer says the pages are a design concept and that names, specifications and images are illustrative.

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

1. Create `prototypes/17-something/index.html`. Copying an existing folder is the quickest start.
2. Link `../../shared/brand/brand.css`. Import what you need from `../../shared/js/kit.js`.
3. Add an entry to `PROTOTYPES` in `lab/prototypes.js`. It needs an id, number, `gen`, name, inspiration, summary, keywords, swatch and ink.
4. Optional: add a thumbnail at `lab/thumbs/17-something.jpg`, about 800 × 500 and showing the top of the page. Without one, the card shows the swatch.

The Lab adds the new prototype to the gallery, the preview list and the compare table.

## Brand assets

- The jewel is the original artwork, copied from the Joule site.
- The wordmark is the original concept #6 artwork, taken pixel for pixel from `JOULE Futuristic Wordmark.png`.
  - It's stored as an alpha mask (`wordmark-mask.webp`), so CSS can recolour it.
  - `wordmark-ink.png` and `wordmark-porcelain.png` are ready-coloured copies.
