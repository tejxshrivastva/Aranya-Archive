"""Richer, warmer, clearer product pictures. Already applied to media/products: running it twice doubles the effect.
Usage: python3 -I enhance-products.py <site folder> <out folder> <folder of unpacked picture zips> [names...]
import sys, glob, os
import numpy as np
from PIL import Image, ImageFilter

site, out = sys.argv[1], sys.argv[2]
T = os.path.realpath(sys.argv[3])   # folder holding the unpacked zips
def lossless(name):
    """the lossless twin of a site picture, when one with the same framing exists"""
    for pat in ('botanicals-*/Website/PNG/', 'src-Vessels-*/Website/', 'src-Pedestals-*/PNG/'):
        hit = glob.glob(f'{T}/{pat}{name}.png')
        if hit: return hit[0]

def bbox(im): return im.split()[3].point(lambda v: 255 if v > 16 else 0).getbbox()

def enhance(im):
    alpha = im.split()[3]
    a = np.asarray(alpha, np.float32) / 255
    rgb = np.asarray(im.convert('RGB'), np.float32) / 255
    # give the see-through surround the neighbouring colour, so sharpening leaves no halo
    blur = lambda x: np.asarray(Image.fromarray((x * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(10)), np.float32) / 255
    near = np.stack([blur(rgb[..., i] * a) for i in range(3)], -1) / np.maximum(blur(a), 1e-3)[..., None]
    rgb = np.where((a < 0.02)[..., None], np.clip(near, 0, 1), rgb)
    p = Image.fromarray((rgb * 255 + .5).astype(np.uint8))
    p = p.filter(ImageFilter.UnsharpMask(radius=14, percent=22, threshold=0))   # clarity
    p = p.filter(ImageFilter.UnsharpMask(radius=1.0, percent=55, threshold=2))  # crispness
    x = np.asarray(p, np.float32) / 255
    x = x - 0.035 * np.sin(2 * np.pi * x)                                       # deeper shadows, brighter lights
    lum = (x * [0.2126, 0.7152, 0.0722]).sum(-1, keepdims=True)
    sat = x.max(-1, keepdims=True) - x.min(-1, keepdims=True)
    x = lum + (x - lum) * (1.12 + 0.24 * (1 - sat))                             # vibrance
    mid = 4 * np.clip(lum, 0, 1) * (1 - np.clip(lum, 0, 1))
    x = x + mid * [0.014, 0.002, -0.016]                                        # warm light, whites stay white
    res = Image.fromarray((np.clip(x, 0, 1) * 255 + .5).astype(np.uint8)).convert('RGBA')
    res.putalpha(alpha)
    return res

names = sys.argv[4:] or sorted(os.path.basename(f)[:-5] for f in glob.glob(f'{site}/media/products/*.webp'))
used = 0
for n in names:
    cur = Image.open(f'{site}/media/products/{n}.webp').convert('RGBA')
    src = cur
    f = lossless(n)
    if f:
        png = Image.open(f).convert('RGBA')
        if png.size == cur.size and all(abs(i - j) <= 3 for i, j in zip(bbox(png), bbox(cur))):
            src = png; used += 1
    enhance(src).save(f'{out}/{n}.webp', 'WEBP', quality=90, method=6, alpha_quality=100)
print(len(names), 'done,', used, 'from lossless originals')
