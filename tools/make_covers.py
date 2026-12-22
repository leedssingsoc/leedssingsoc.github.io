"""Make the small copies the page shows before anything is opened, so phones don't download full-size photos.

  covers/<name>.jpg      640px wide: album cover tiles in the Gallery (first photo, video poster or data-cover)
  covers/sm-<name>.jpg   220px wide: little posters in "Already happened"

Run after adding an album or a past-event row: python tools/make_covers.py
(If a cover is missing the page falls back to the full-size photo, so nothing breaks.)
"""
import re, pathlib
from PIL import Image, ImageOps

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
    im.save(dst, quality=80, optimize=True, progressive=True)
    print(f'{dst.relative_to(root)}  {src.stat().st_size // 1024} KB -> {dst.stat().st_size // 1024} KB')

gallery = html[html.index('id="gallery"'):html.index('id="play"')]
for album in re.split(r'<div class="album"', gallery)[1:]:
    m = (re.match(r'[^>]*data-cover="([^"]+)"', album)
         or re.search(r'<figure class="print[^>]*>\s*<img[^>]*?src="([^"]+)"', album)
         or re.search(r'poster="([^"]+)"', album))
    if m: make(m.group(1), 640)
for name in re.findall(r'class="thumb" src="(?:covers/sm-)?([\w.-]+)"', html):
    make(name, 220, 'sm-')
