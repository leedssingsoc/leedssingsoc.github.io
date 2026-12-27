"""Make the small copies the page shows before anything is opened, so phones don't download full-size photos.

  covers/<name>.jpg      640px wide: album cover tiles in the Gallery (first photo, video poster or data-cover)
  covers/lg-<name>.jpg   up to 1280px wide: the same covers for big tiles and sharp (retina) screens
  covers/sm-<name>.jpg   220px wide: little posters in "Already happened"

Run after adding an album or a past-event row: python tools/make_covers.py
It also measures how much REAL detail each cover has (tools/sharpness.py) and writes it to #cover-info in index.html. The
gallery uses that so a soft photo is only ever shown small. It prints a warning when an album has no sharp cover.
(If a cover is missing the page falls back to the full-size photo, so nothing breaks.)
"""
import json, re, pathlib
from PIL import Image, ImageOps
from sharpness import real_size

root = pathlib.Path(__file__).resolve().parent.parent
html = (root / 'index.html').read_text(encoding='utf-8')
out = root / 'covers'; out.mkdir(exist_ok=True)

def make(name, width, prefix=''):
    src, dst = root / name, out / (prefix + name)
    if dst.exists() and dst.stat().st_mtime >= src.stat().st_mtime:
        return
    im = ImageOps.exif_transpose(Image.open(src)).convert('RGB')
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(dst, quality=84, optimize=True, progressive=True)
    print(f'{dst.relative_to(root)}  {src.stat().st_size // 1024} KB -> {dst.stat().st_size // 1024} KB')

info = {}
gallery = html[html.index('id="gallery"'):html.index('id="play"')]
for album in re.split(r'<div class="album"', gallery)[1:]:
    m = (re.match(r'[^>]*data-cover="([^"]+)"', album)
         or re.search(r'<figure class="print[^>]*>\s*<img[^>]*?src="([^"]+)"', album)
         or re.search(r'poster="([^"]+)"', album))
    if not m: continue
    name = m.group(1); make(name, 640)
    w, h, rw, rh = real_size(root / name)
    if w > 640: make(name, 1280, 'lg-')
    # the photo's average colour, shown in its place until it loads
    tint = '#%02x%02x%02x' % Image.open(root / name).convert('RGB').resize((1, 1), Image.BOX).getpixel((0, 0))
    info[name] = [rw, rh, w, h, tint]
    if min(rw, rh) < 520:
        print(f'! SOFT COVER {name}: only about {rw}x{rh} of real detail, so it is shown small. Ask for the original photo or pick another with data-cover.')
for name in re.findall(r'class="thumb" src="(?:covers/sm-)?([\w.-]+)"', html):
    make(name, 220, 'sm-')
new = re.sub(r'(<script type="application/json" id="cover-info">).*?(</script>)', lambda m: m.group(1) + json.dumps(info) + m.group(2), html, flags=re.S)
if new != html: (root / 'index.html').write_text(new, encoding='utf-8'); print('cover-info updated')
