"""Cut the glass frame, pill and heart button out of the reference card image.

How the files in assets/glass/ were made. Run it from a folder that holds the reference card image as ref.png
(987x1593, the "Pink Water Lily" glass card):

    python3 make_glass_assets.py <output folder>

It writes card-frame.png, card-pill.png and card-heart.png (convert them to lossless WebP for the site).
Needs Pillow, NumPy and OpenCV.

reference (987x1593): card box x 22..964, y 24..1550, corner radius ~96;
heart circle centre (863.5,116) r 58.5; pill x 69..920, y 1360..1494 (r 67).
"""
import numpy as np, cv2, sys
from PIL import Image

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
ref = np.asarray(Image.open('ref.png').convert('RGB')).astype(np.float32)
H, W, _ = ref.shape
X0, Y0, X1, Y1 = 22, 24, 964, 1550
R = 96.0
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)


def rr_sdf(cx, cy, hx, hy, r):
    qx = np.abs(xx - cx) - (hx - r)
    qy = np.abs(yy - cy) - (hy - r)
    return np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2) + np.minimum(np.maximum(qx, qy), 0) - r


card_sdf = rr_sdf((X0 + X1) / 2, (Y0 + Y1) / 2, (X1 - X0) / 2 + 0.5, (Y1 - Y0) / 2 + 0.5, R)
d_in = -card_sdf                                           # distance inside the outline (>0 inside)

# ---- 1) take the heart button out of the top-right corner (fill from the mirrored, clean top-left corner)
hcx, hcy = 863.5, 116.0
mir = np.zeros_like(ref)
for x in range(W):
    xs = X0 + X1 - x
    if 0 <= xs < W:
        mir[:, x] = ref[:, xs]
ex, ey, er = 863.5, 126.0, 82.0                            # a little lower: the button's shadow falls below it
dist = np.sqrt((xx - ex) ** 2 + (yy - ey) ** 2)
hole = (dist <= er).astype(np.float32)
ring = (dist > er + 4) & (dist < er + 18) & (xx < X1 - 4) & (yy > Y0 + 4)
off = ref[ring].mean(axis=0) - mir[ring].mean(axis=0)
f = cv2.GaussianBlur(hole, (0, 0), 9)
f = np.clip(f * 1.15, 0, 1)[..., None]
ref2 = ref * (1 - f) + (mir + off) * f

# ---- 2) take the pill out of the bottom corners (inpaint)
pill_sdf = rr_sdf(494.5, 1427.0, 425.5 + 0.5, 67.0 + 0.5, 67.0)
pmask = (pill_sdf <= 16).astype(np.uint8) * 255
u8 = np.clip(ref2, 0, 255).astype(np.uint8)
ref3 = cv2.inpaint(u8, pmask, 9, cv2.INPAINT_TELEA).astype(np.float32)
Image.fromarray(np.clip(ref3, 0, 255).astype(np.uint8)).save('ref_clean.png')


def c2a(rgb):
    """colour-to-alpha over white: the pixel composited on white gives back the original"""
    d = 255.0 - rgb
    a = np.clip(d.max(axis=-1) / 255.0, 0, 1)
    col = np.clip(255.0 - d / np.maximum(a[..., None], 1e-6), 0, 255)
    a = np.where(a < 0.006, 0, a)
    return col, a


# how much of the soft glass band is kept: thick along the top and sides, thin along the bottom
T_SIDE, T_BOTTOM = 66.0, 36.0
u = np.clip((yy - 1430) / 45.0, 0, 1)
T = T_SIDE - (T_SIDE - T_BOTTOM) * u
mask = np.clip((T - d_in) / 12.0, 0, 1) * np.clip((d_in + 1.5) / 1.5, 0, 1)

C, M, BZ = 170, 48, 64
S = 2 * C + M

# strip profiles (averaged source rgb), used both for the straight edges and to ease the corners into them
top_rgb = ref3[Y0:Y0 + C, 260:700].mean(axis=1)                      # C x 3   (row profile)
bot_rgb = ref3[Y1 + 1 - C:Y1 + 1, 260:700].mean(axis=1)
left_rgb = ref3[250:700, X0:X0 + C].mean(axis=0)                     # C x 3   (column profile)
right_rgb = ref3[250:700, X1 + 1 - C:X1 + 1].mean(axis=0)
top_m = mask[Y0:Y0 + C, 260:700].mean(axis=1)
bot_m = mask[Y1 + 1 - C:Y1 + 1, 260:700].mean(axis=1)
left_m = mask[250:700, X0:X0 + C].mean(axis=0)
right_m = mask[250:700, X1 + 1 - C:X1 + 1].mean(axis=0)


def sstep(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def corner(y0, x0, v_target, h_target, v_at_end, h_at_end):
    """crop a CxC corner and ease it into the neighbouring strips.
    h_target: profile (per row) of the strip beside it, joined at the left/right side of the corner
    v_target: profile (per column) of the strip above/below it, joined at its top/bottom side"""
    rgb = ref3[y0:y0 + C, x0:x0 + C].copy()
    r = np.arange(C, dtype=np.float32)[:, None]
    c = np.arange(C, dtype=np.float32)[None, :]
    # horizontal neighbour (top or bottom strip): joint at the right (h_at_end) or left side
    wx = sstep((c - (C - BZ)) / BZ) if h_at_end else sstep((BZ - c) / BZ)
    rgb = rgb * (1 - wx[..., None]) + h_target[:, None, :] * wx[..., None]
    # vertical neighbour (left or right strip): joint at the bottom (v_at_end) or top side
    wy = sstep((r - (C - BZ)) / BZ) if v_at_end else sstep((BZ - r) / BZ)
    rgb = rgb * (1 - wy[..., None]) + v_target[None, :, :] * wy[..., None]
    return rgb, mask[y0:y0 + C, x0:x0 + C]


F = np.zeros((S, S, 4), np.float32)


def put(dst_y, dst_x, rgb, m):
    col, a = c2a(rgb)
    F[dst_y:dst_y + rgb.shape[0], dst_x:dst_x + rgb.shape[1], :3] = col
    F[dst_y:dst_y + rgb.shape[0], dst_x:dst_x + rgb.shape[1], 3] = a * m * 255.0


# corners:  (source y0, x0, vertical-strip profile, horizontal-strip profile, joins at bottom?, joins at right?)
rgb, m = corner(Y0, X0, left_rgb, top_rgb, True, True);                 put(0, 0, rgb, m)             # top-left
rgb, m = corner(Y0, X1 + 1 - C, right_rgb, top_rgb, True, False);       put(0, C + M, rgb, m)         # top-right
rgb, m = corner(Y1 + 1 - C, X0, left_rgb, bot_rgb, False, True);        put(C + M, 0, rgb, m)         # bottom-left
rgb, m = corner(Y1 + 1 - C, X1 + 1 - C, right_rgb, bot_rgb, False, False); put(C + M, C + M, rgb, m)  # bottom-right

# straight edges: the averaged profile repeated M times
put(0, C, np.repeat(top_rgb[:, None, :], M, axis=1), np.repeat(top_m[:, None], M, axis=1))
put(C + M, C, np.repeat(bot_rgb[:, None, :], M, axis=1), np.repeat(bot_m[:, None], M, axis=1))
put(C, 0, np.repeat(left_rgb[None, :, :], M, axis=0), np.repeat(left_m[None, :], M, axis=0))
put(C, C + M, np.repeat(right_rgb[None, :, :], M, axis=0), np.repeat(right_m[None, :], M, axis=0))

Image.fromarray(np.clip(F, 0, 255).astype(np.uint8), 'RGBA').save(f'{OUT}/card-frame.png')
print('frame', F.shape, 'C=', C)

# ---- pill: 3-slice (cap | middle | cap), opaque inside the pill outline ---------------------------------
PX0, PX1, PY0, PY1 = 69, 920, 1360, 1494
PR, CAP, PAD, MID, PBZ = 67, 160, 2, 40, 70
ph = PY1 - PY0 + 1 + 2 * PAD
pw = 2 * CAP + MID
rows = slice(PY0 - PAD, PY1 + 1 + PAD)
mid_prof = ref[rows, 250:330].mean(axis=1)                  # ph x 3 : the clean middle of the pill (left of the label)


def ease(block, at_right):
    """blend the inner side of a cap into the middle profile so the three pieces join without a seam"""
    n = block.shape[1]
    c = np.arange(n, dtype=np.float32)[None, :]
    w = sstep((c - (n - PBZ)) / PBZ) if at_right else sstep((PBZ - c) / PBZ)
    return block * (1 - w[..., None]) + mid_prof[:, None, :] * w[..., None]


left_cap = ease(ref[rows, PX0:PX0 + CAP].copy(), True)
right_cap = ease(ref[rows, PX1 + 1 - CAP:PX1 + 1].copy(), False)
pill = np.zeros((ph, pw, 4), np.float32)
pill[:, 0:CAP, :3] = left_cap
pill[:, pw - CAP:pw, :3] = right_cap
pill[:, CAP:CAP + MID, :3] = np.repeat(mid_prof[:, None, :], MID, axis=1)
py, px = np.mgrid[0:ph, 0:pw].astype(np.float32)
qx = np.abs(px - (pw - 1) / 2) - (pw / 2 - PR)
qy = np.abs(py - (ph - 1) / 2) - ((ph - 2 * PAD) / 2 - PR)
sd = np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2) + np.minimum(np.maximum(qx, qy), 0) - PR
pill[..., 3] = np.clip(0.5 - sd, 0, 1) * 255
Image.fromarray(np.clip(pill, 0, 255).astype(np.uint8), 'RGBA').save(f'{OUT}/card-pill.png')
print('pill', pill.shape)

# ---- heart button: the circle, with the heart glyph painted out -----------------------------------------
hs = 117 + 4
sx0, sy0 = int(round(hcx - hs / 2)), int(round(hcy - hs / 2))
patch = ref[sy0:sy0 + hs, sx0:sx0 + hs].copy()
gray = patch.mean(axis=2)
dark = cv2.dilate((gray < 150).astype(np.uint8) * 255, np.ones((9, 9), np.uint8))
patch8 = cv2.inpaint(np.clip(patch, 0, 255).astype(np.uint8), dark, 7, cv2.INPAINT_TELEA)
hy, hx = np.mgrid[0:hs, 0:hs].astype(np.float32)
cdist = np.sqrt((hx - (hcx - sx0)) ** 2 + (hy - (hcy - sy0)) ** 2)
hsil = np.clip(58.5 + 0.5 - cdist, 0, 1)
heart = np.dstack([patch8.astype(np.float32), hsil * 255])
Image.fromarray(np.clip(heart, 0, 255).astype(np.uint8), 'RGBA').save(f'{OUT}/card-heart.png')
print('heart', heart.shape)
