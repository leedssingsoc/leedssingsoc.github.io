"""How big can a picture be shown before it looks soft? Pixel size alone lies: enlarged photos (AI upscales, screenshots,
video stills) have lots of pixels but little detail. real_size() finds the detail that is really there.

python tools/sharpness.py photo.jpg [...]   prints pixel size and real size
"""
import sys
import numpy as np
from PIL import Image, ImageOps

def real_size(path):
    im = ImageOps.exif_transpose(Image.open(path)).convert('L')
    a = np.asarray(im, float)
    k = 1.0
    # Shrink and re-enlarge: if almost nothing in the sharpest areas is lost, that detail was never there.
    for s in (.9, .8, .7, .6, .5, .4, .3):
        small = im.resize((max(8, round(im.width * s)), max(8, round(im.height * s))), Image.LANCZOS)
        loss = np.abs(a - np.asarray(small.resize(im.size, Image.LANCZOS), float))
        if np.percentile(loss, 98) > 7: break
        k = s
    return im.width, im.height, round(im.width * k), round(im.height * k)

if __name__ == '__main__':
    for f in sys.argv[1:]:
        w, h, rw, rh = real_size(f)
        print(f'{f:44} {w}x{h}  real detail {rw}x{rh}')
