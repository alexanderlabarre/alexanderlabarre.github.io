from PIL import Image, ImageFilter
import glob, sys
dst = sys.argv[1]  # e.g. ../../assets/art
for f in glob.glob('*.png'):
    if f.endswith('-depth.png'): continue
    n = f[:-4]
    im = Image.open(f)
    has_alpha = im.mode == 'RGBA' and im.getextrema()[3][0] < 255
    if not has_alpha: im = im.convert('RGB')
    W = im.width // 2
    for w, suf in ((W, ''), (W // 2, '-sm')):
        h = round(im.height * w / im.width)
        im.resize((w, h), Image.LANCZOS).save(f"{dst}/{n}{suf}.webp", quality=86, method=6)
    d = Image.open(f"{n}-depth.png").convert('L')
    dw = W // 2
    d = d.resize((dw, round(d.height * dw / d.width)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(4))
    d.save(f"{dst}/{n}-depth.webp", quality=82)
    print(n, im.size, 'alpha' if has_alpha else 'opaque', d.getextrema())
