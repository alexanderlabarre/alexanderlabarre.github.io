<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>{TITLE}</title>
  <meta name="description" content="{DESC}">
  <link rel="canonical" href="https://alexanderlabarre.github.io/Joule/{PATH}">
  <meta name="theme-color" content="#F5F4F0" id="meta-theme">
  <meta property="og:title" content="{TITLE}">
  <meta property="og:description" content="{DESC}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="https://alexanderlabarre.github.io/Joule/{PATH}">
  <meta property="og:image" content="https://alexanderlabarre.github.io/Joule/assets/art/house-evening.webp">
  <link rel="icon" href="{R}assets/brand/joule-jewel-64.png" type="image/png">
  <link rel="apple-touch-icon" href="{R}assets/brand/joule-jewel-192.png">
  <script>
    (function () {
      var d = document.documentElement, p = {};
      try { p = JSON.parse(localStorage.getItem('joule.prefs') || '{}'); } catch (e) {}
      var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      d.dataset.theme = p.theme === 'dark' ? 'dark' : 'light';
      d.dataset.motion = p.motion || (reduce ? 'reduced' : 'full');
      try { if (sessionStorage.getItem('joule.seen')) d.classList.add('seen'); } catch (e) {}
      d.classList.add('js');
    })();
  </script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,300..700&display=swap">
  <link rel="stylesheet" href="{R}assets/css/joule.css">
  <script type="module" src="{R}assets/js/main.js"></script>
</head>
