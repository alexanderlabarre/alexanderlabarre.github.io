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
  index.html              page markup and the brand SVG sprite (jewel + wordmark)
  assets/brand/           standalone SVGs: joule-symbol.svg (also the favicon), joule-wordmark.svg
  assets/css/joule.css    design tokens (light + dark themes) and all styles
  assets/js/
    main.js               entry point; starts each module independently
    prefs.js              theme / motion / effects / sound, saved in localStorage
    smooth-scroll.js      momentum wheel scrolling (frame-rate independent)
    nav.js                mega menu, mobile menu, settings panel, anchor links
    hero-field.js         WebGL light field behind the hero (adaptive, pauses off-screen)
    jewel.js              cursor-tilting, clickable hero jewel
    energy-demo.js        interactive home energy model
    widgets.js            reveals, statement, carousel, joule scale, spotlights, copy, sun counter
    sound.js              optional synthesized UI sounds (off by default)
```

## Adding a section

1. Add a `<section class="section" id="...">` to `index.html`. Use `data-reveal` on elements that should fade in, and `data-spot` on cards that should get the cursor spotlight.
2. Link it from the mega menu (`.mega-panel`) and the mobile menu (`.mobile-menu`).
3. If it needs JavaScript, add a module in `assets/js/` and start it from `main.js` with `safe(...)`.

Colours come from CSS variables in `joule.css`; set them for both `[data-theme="light"]` and `[data-theme="dark"]`.
