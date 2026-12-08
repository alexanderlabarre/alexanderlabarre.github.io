# Joule website

Static site served at https://alexanderlabarre.github.io/Joule/. No build step, no dependencies.

## Run locally

From the repository root (the folder that contains `Joule/`):

```
python -m http.server 8000
```

Then open http://localhost:8000/Joule/. Opening `index.html` directly from disk won't work, because browsers block JavaScript modules on `file://`.

## Structure

```
Joule/
  index.html              page markup and the wordmark SVG sprite
  assets/brand/           joule-jewel.png / .webp (original jewel, transparent), -64 / -192 icons,
                          joule-wordmark.svg (traced placeholder, see "Brand assets" below)
  assets/art/             isometric concept illustrations (generate, store, distribute, consume)
  assets/css/joule.css    design tokens (light + dark themes) and all styles
  assets/js/
    main.js               entry point; starts each module independently
    prefs.js              theme / motion / effects / sound, saved in localStorage
    smooth-scroll.js      momentum wheel scrolling (frame-rate independent)
    nav.js                mega menu (inert panels, keyboard), mobile menu, settings, anchor links
    warp.js               WebGL layer that redraws <img data-warp> with scroll / cursor warping
    type.js               typewriter reveal for [data-type] text
    hero.js               hero parallax, jewel tilt and click-to-charge
    energy-demo.js        interactive home energy model (isometric scene built in code)
    widgets.js            reveals, carousel, joule scale, magnetic buttons, copy, sun counter
    sound.js              optional synthesized UI sounds (off by default)
```

## Adding a section

1. Add a `<section class="section" id="...">` to `index.html`. Put `data-type` on headings and short text that should type in, `data-reveal` on blocks that should fade in, and `data-warp` on images that should warp.
2. Link it from the mega menu (`.mega-panel`) and the mobile menu (`.mobile-menu`).
3. If it needs JavaScript, add a module in `assets/js/` and start it from `main.js` with `safe(...)`.

Colours come from CSS variables in `joule.css`; set them for both `[data-theme="light"]` and `[data-theme="dark"]`.

## Brand assets

- The jewel (`joule-jewel.*`) is the original artwork, with the white background removed exactly (no redrawing).
- The wordmark is still a hand trace of concept #6 (`joule-wordmark.svg` and the `#s-word` symbol in `index.html`). To replace it, add the original file as `assets/brand/joule-wordmark.svg` (vector preferred) or a high-resolution PNG on a transparent or white background, and swap the `<symbol id="s-word">` contents.
