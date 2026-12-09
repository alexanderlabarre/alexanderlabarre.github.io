# Joule website (v3)

Static site served at https://alexanderlabarre.github.io/Joule/. Plain HTML, CSS and JavaScript modules.
No framework and no server; GitHub Pages serves the files as they are.

The previous version (v2) is in git history: `git show f20df2e:Joule/index.html`, or check out
commit `f20df2e` to see the whole thing.

## Run locally

From the repository root (the folder that contains `Joule/`):

```
python -m http.server 8000
```

Open http://localhost:8000/Joule/. Opening the files straight from disk won't work, because browsers
block JavaScript modules on `file://`.

## Pages

| Path | What it is |
| --- | --- |
| `/Joule/` | Home: hero, the idea, plug-in solar, 10-second solar demo, a day of sunlight, roadmap, joule converter, progress, contact |
| `/Joule/products/` | Each product and its honest status (in development / planned / exploring) |
| `/Joule/tools/` | Solar estimator (in development, preview only), joule converter, link to the story |
| `/Joule/company/` | About, approach, progress, contact |
| `/Joule/one-joule/` | “One Joule”, a short scrolling story about a single joule |

## Editing pages

Pages are written once as templates in `_source/site-src/` and stamped with the shared head,
header (mega menu) and footer:

```
python Joule/_source/site-src/build.py
```

That rewrites every `index.html`. Edit the `.tpl` files, not the generated HTML, or your change will be
overwritten next time. Folders starting with `_` are not published by GitHub Pages (Jekyll), so
`_source/` stays in the repo without being served.

## Code

```
assets/css/joule.css   tokens (light and dark), layout, components, motion, responsive rules
assets/js/
  main.js      boot: starts each module; loader; accordion; copy buttons
  prefs.js     theme / motion / sound, saved in localStorage ('joule.prefs')
  core.js      the single rAF loop, inertial wheel scrolling, velocity, pointer, anchor glide
  media.js     WebGL2 layer for <figure data-media>: scroll-velocity curvature, depth parallax,
               hover focus pull, elastic reveal. Falls back to the plain <img>.
  nav.js       mega menu, mobile menu, settings popover
  spy.js       left scrollspy with per-section progress; bottom pill on small screens
  reveal.js    elastic block and word reveals, count-up
  thread.js    the Daylight Thread (scroll-drawn line, travelling joule, LED nodes) and --day
  demo.js      the 10-second solar demo (formula in the file header)
  convert.js   joule converter
  sound.js     optional synthesized UI sounds (off by default)
```

### Scrolling
Wheel input is smoothed with an exponential glide, time constant 122 ms (the previous site used
105 ms, so roughly 15% more glide). It's computed from real frame time, so it runs the same at any
refresh rate. Reversing direction restarts from the current position. Touch, keyboard, scrollbar,
find-in-page and inner scroll areas stay native. Reduced motion turns smoothing off.

### Media markup
```html
<figure class="media" data-media data-bend data-depth="assets/art/x-depth.webp">
  <img src="assets/art/x.webp" alt="…" width="1200" height="900">
  <figcaption class="concept">Concept render</figcaption>
</figure>
```
`data-bend` opts in to scroll curvature. `data-depth` adds cursor depth. `data-depth-amount` sets its
strength (default 0.022).

## Artwork

Every image in `assets/art/` is a computer-generated concept render, labelled on the site as such.
They come from a small three.js scene in `_source/art-studio/`:

```
cd Joule/_source/art-studio
python serve.py 8020
```

Then open, for example:

- `http://localhost:8020/?scene=house&time=morning`. Times: morning, noon, afternoon, evening, night.
- `?scene=balcony&time=afternoon`
- `?scene=kit`

Add `&w=1600&h=1000&ss=2&save=house-morning` to render at 2× and save a beauty PNG plus a depth PNG
into `out/`. Camera overrides: `tx ty tz dist yaw pitch fov`.

To convert the renders:

```
cd out
python ../convert.py ../../../assets/art
```

This writes a full-size webp, a `-sm` webp and a blurred `-depth` webp for each render.

## Brand assets

- `assets/brand/wordmark-mask.webp` is the original wordmark artwork. It is used as a CSS mask, so it
  takes any colour without being redrawn or distorted.
- `joule-jewel*.png/webp` is the original jewel.
- `joule-wordmark.svg` is the older traced placeholder, kept for reference.

## Honesty rules the content follows

- Nothing is presented as for sale. Each product carries a status.
- The solar demo is labelled illustrative and shows its formula.
- The solar estimator links to a preview page, not to a fake tool.
- Plug-in solar facts describe the category in general, not Joule specifications.
