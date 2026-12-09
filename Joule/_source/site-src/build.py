"""Stamps the shared head, header and footer into each page body and writes static HTML.
Usage: python build.py  (writes into the Joule folder two levels up)"""
import sys, os, glob
here = os.path.dirname(os.path.abspath(__file__))
out = sys.argv[1] if len(sys.argv) > 1 else os.path.normpath(os.path.join(here, "..", ".."))
read = lambda n: open(os.path.join(here, n), encoding='utf8').read()
head, header, footer = read('_head.tpl'), read('_header.tpl'), read('_footer.tpl')
PAGES = {
  'index':     ('', 'Joule — Energy, made simple', 'Joule is a new energy technology company, starting with plug-in solar and building toward storage, home energy management and more.'),
  'products':  ('products/', 'Products — Joule', 'Where each Joule product stands: plug-in solar kit in development; home battery and energy management planned.'),
  'tools':     ('tools/', 'Tools — Joule', 'Joule’s energy tools: the joule converter, the 10-second solar demo, and the solar estimator in development.'),
  'company':   ('company/', 'Company — Joule', 'About Joule, an early-stage energy technology company: approach, progress and contact.'),
  'one-joule': ('one-joule/', 'One Joule — Joule', 'A short scrolling story that follows a single joule of energy through a home.'),
}
for name, (path, title, desc) in PAGES.items():
    f = os.path.join(here, f'{name}.body.tpl')
    if not os.path.exists(f): continue
    R = '../' if path else ''
    body = read(f'{name}.body.tpl').replace('{HEADER}', header).replace('{FOOTER}', footer)
    html = head + body
    for k, v in {'{R}': R, '{TITLE}': title, '{DESC}': desc, '{PATH}': path}.items(): html = html.replace(k, v)
    dst = os.path.join(out, path, 'index.html')
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    open(dst, 'w', encoding='utf8', newline='\n').write(html)
    print('wrote', dst)
