# Turns a heavy butterfly model (GLB) into a light one that can flap on a web page.
# Run  python3 -I tools/make-butterfly.py  <model.glb>  <out.glb>   (needs numpy and Pillow)
#
# Wings: two thin sheets that follow the model's wing surface, painted with pictures of the model
# taken from above and from below. Body and antennae: the model's own shape, simplified.
# Expects a symmetric butterfly lying along +Z (head forward), +Y up, wings spread.
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageChops, ImageFilter

SRC, OUT = sys.argv[1], sys.argv[2]
ROOT_X = 0.055          # half width of the body: wings start here

b = open(SRC, 'rb').read()
L = struct.unpack('<I', b[12:16])[0]
j = json.loads(b[20:20 + L])
BIN = 20 + L + 8


def view(i):
    bv = j['bufferViews'][i]
    o = BIN + bv.get('byteOffset', 0)
    return b[o:o + bv['byteLength']], bv.get('byteStride')


def acc(i):
    a = j['accessors'][i]
    raw, stride = view(a['bufferView'])
    dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}[a['componentType']]
    n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
    size = n * np.dtype(dt).itemsize
    off = a.get('byteOffset', 0)
    if stride and stride != size:
        rows = np.frombuffer(raw, np.uint8, offset=off, count=a['count'] * stride - (stride - size))
        rows = np.lib.stride_tricks.as_strided(rows, (a['count'], size), (stride, 1))
        return np.frombuffer(rows.tobytes(), dt).reshape(-1, n)
    return np.frombuffer(raw, dt, a['count'] * n, off).reshape(-1, n)


p = j['meshes'][0]['primitives'][0]
V = acc(p['attributes']['POSITION']).astype(np.float32)
UV = acc(p['attributes']['TEXCOORD_0']).astype(np.float32)
F = acc(p['indices']).reshape(-1, 3).astype(np.int64)
base = j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']
tex_raw, _ = view(j['images'][j['textures'][base]['source']]['bufferView'])
TEX = np.array(Image.open(io.BytesIO(tex_raw)).convert('RGB').resize((2048, 2048), Image.LANCZOS))


def colour(uv):
    h, w = TEX.shape[:2]
    return TEX[np.clip((uv[:, 1] * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1)]


ax = np.abs(V[:, 0])
# antennae are the only thin strands near the head: seen from above, erasing thin shapes leaves the wings
G = 400                                            # cells per model unit
cx = np.clip(((V[:, 0] - V[:, 0].min()) * G).astype(int), 0, None)
cz = np.clip(((V[:, 2] - V[:, 2].min()) * G).astype(int), 0, None)
occ = np.zeros((cz.max() + 1, cx.max() + 1), np.uint8)
occ[cz, cx] = 255
solid = Image.fromarray(occ).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
solid = solid.filter(ImageFilter.MinFilter(15)).filter(ImageFilter.MaxFilter(17))
antenna = (np.array(solid)[cz, cx] == 0) & (V[:, 2] > 0.19) & (ax < 0.27)
wing_v = (ax >= ROOT_X) & ~antenna

# ---------- pictures of the wings from above and below ----------
half = ax.max()
zmin, zmax = V[wing_v, 2].min(), V[wing_v, 2].max()
PPU = 512 / (half - ROOT_X)                       # pixels per model unit
TW, TH = 512, int(np.ceil((zmax - zmin) * PPU))

# many sample points inside every wing triangle stand in for a rasteriser
bary = []
N = 6
for i in range(N + 1):
    for k in range(N + 1 - i):
        bary.append((i / N, k / N, 1 - (i + k) / N))
bary = np.array(bary, np.float32)
Fw = F[wing_v[F].all(axis=1)]


def picture(side, top):
    f = Fw[np.sign(V[Fw[:, 0], 0]) == side]
    colr = np.zeros((TH, TW, 4), np.uint8)
    depth = np.full(TH * TW, -np.inf, np.float32)
    flat = colr.reshape(-1, 4)
    for s in range(0, len(f), 100000):
        t = f[s:s + 100000]
        P = np.einsum('sk,tkc->tsc', bary, V[t]).reshape(-1, 3)
        T = np.einsum('sk,tkc->tsc', bary, UV[t]).reshape(-1, 2)
        u = np.clip(((np.abs(P[:, 0]) - ROOT_X) * PPU).astype(int), 0, TW - 1)
        v = np.clip(((zmax - P[:, 2]) * PPU).astype(int), 0, TH - 1)
        d = P[:, 1] if top else -P[:, 1]
        idx = v * TW + u
        order = np.argsort(d, kind='stable')          # nearest to the eye is written last
        idx, d, T = idx[order], d[order], T[order]
        win = d > depth[idx]
        idx, d, T = idx[win], d[win], T[win]
        depth[idx] = d
        flat[idx, :3] = colour(T)
        flat[idx, 3] = 255
    im = Image.fromarray(colr)
    # close pin-holes and bleed the colour outwards so the edge never shows a dark fringe
    a = im.getchannel('A').filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
    rgb = np.array(im)[..., :3].astype(np.float32)
    have = np.array(im)[..., 3] > 0
    for _ in range(8):
        acc_c = np.zeros_like(rgb)
        acc_n = np.zeros(have.shape, np.float32)
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
            h = np.roll(have, (dy, dx), (0, 1))
            acc_c += np.roll(rgb, (dy, dx), (0, 1)) * h[..., None]
            acc_n += h
        new = ~have & (acc_n > 0)
        rgb[new] = acc_c[new] / acc_n[new][:, None]
        have |= new
    a = ImageChops.darker(a, a.filter(ImageFilter.MinFilter(7)).filter(ImageFilter.MaxFilter(7)))   # no stray specks
    if not top:
        # a monarch's underside is paler than its back, most of all on the hind wing
        orange = (rgb[..., 0] > 140) & (rgb[..., 1] > 55) & (rgb[..., 2] < 110)
        row = np.linspace(0, 1, TH)[:, None]
        mix = np.where(orange, 0.16 + 0.34 * np.clip((row - 0.4) * 4, 0, 1), 0)[..., None]
        rgb = rgb * (1 - mix) + np.array([232, 184, 104], np.float32) * mix
    out = Image.fromarray(rgb.astype(np.uint8)).convert('RGBA')
    out.putalpha(a)
    return out


# ---------- the wing sheets ----------
GX, GZ = 24, 30


def surface(side):
    m = wing_v & (np.sign(V[:, 0]) == side)
    u = (np.abs(V[m, 0]) - ROOT_X) / (half - ROOT_X) * GX
    v = (zmax - V[m, 2]) / (zmax - zmin) * GZ
    y = V[m, 1]
    top = np.full((GZ + 1, GX + 1), -np.inf)
    bot = np.full((GZ + 1, GX + 1), np.inf)
    iu, iv = np.clip(np.rint(u).astype(int), 0, GX), np.clip(np.rint(v).astype(int), 0, GZ)
    np.maximum.at(top, (iv, iu), y)
    np.minimum.at(bot, (iv, iu), y)
    h = np.where(np.isfinite(top), (top + bot) / 2, np.nan)
    while np.isnan(h).any():                                   # spread heights into empty corners
        s = np.zeros_like(h)
        n = np.zeros_like(h)
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
            r = np.roll(h, (dy, dx), (0, 1))
            if dy == 1:
                r[0] = np.nan
            if dy == -1:
                r[-1] = np.nan
            if dx == 1:
                r[:, 0] = np.nan
            if dx == -1:
                r[:, -1] = np.nan
            ok = ~np.isnan(r)
            s[ok] += r[ok]
            n[ok] += 1
        fill = np.isnan(h) & (n > 0)
        h[fill] = s[fill] / n[fill]
    for _ in range(2):                                          # a little smoothing
        e = np.pad(h, 1, mode='edge')
        h = (e[1:-1, 1:-1] * 4 + e[:-2, 1:-1] + e[2:, 1:-1] + e[1:-1, :-2] + e[1:-1, 2:]) / 8
    return h


def sheet(side, alpha, h, top):
    a = np.array(alpha)
    pos, uv, idx, num = [], [], [], {}

    def vert(i, k):
        if (i, k) not in num:
            num[(i, k)] = len(pos)
            x = side * (ROOT_X + k / GX * (half - ROOT_X))
            z = zmax - i / GZ * (zmax - zmin)
            pos.append((x, h[i, k] + (0.0015 if top else -0.0015), z))
            uv.append((k / GX, i / GZ))
        return num[(i, k)]

    for i in range(GZ):
        for k in range(GX):
            y0, y1 = int(i / GZ * TH), int((i + 1) / GZ * TH) + 1
            x0, x1 = int(k / GX * TW), int((k + 1) / GX * TW) + 1
            if a[y0:y1, x0:x1].max() < 128:
                continue
            q = [vert(i, k), vert(i + 1, k), vert(i + 1, k + 1), vert(i, k + 1)]
            tris = [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
            for t in tris:
                P = [np.array(pos[n]) for n in t]
                ny = np.cross(P[1] - P[0], P[2] - P[0])[1]
                idx.append(t if (ny > 0) == top else (t[0], t[2], t[1]))
    return np.array(pos, np.float32), np.array(uv, np.float32), np.array(idx, np.uint32)


# ---------- the body ----------
def body():
    f = F[(~wing_v)[F].any(axis=1) & (np.abs(V[F][:, :, 0]).max(axis=1) < ROOT_X * 1.6) |
          antenna[F].all(axis=1)]
    used = np.unique(f)
    cell = 0.0095
    keys = np.floor(V[used] / cell).astype(np.int64)
    uniq, inv = np.unique(keys, axis=0, return_inverse=True)
    inv = inv.ravel()
    n = len(uniq)
    cnt = np.bincount(inv, minlength=n)[:, None]
    pos = np.stack([np.bincount(inv, V[used, c], n) for c in range(3)], 1) / cnt
    srgb = colour(UV[used]).astype(np.float32) / 255
    lin = np.where(srgb <= 0.04045, srgb / 12.92, ((srgb + 0.055) / 1.055) ** 2.4)
    col = np.stack([np.bincount(inv, lin[:, c], n) for c in range(3)], 1) / cnt
    remap = np.zeros(len(V), np.int64)
    remap[used] = inv
    t = remap[f]
    t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
    _, first = np.unique(np.sort(t, axis=1), axis=0, return_index=True)
    t = t[first]
    return pos.astype(np.float32), col.astype(np.float32), t.astype(np.uint32)


# ---------- write the light model ----------
chunks, views, accs, images, textures, materials, meshes, nodes = [], [], [], [], [], [], [], []
size = 0


def add_view(data):
    global size
    pad = (4 - len(data) % 4) % 4
    views.append({'buffer': 0, 'byteOffset': size, 'byteLength': len(data)})
    chunks.append(data + b'\0' * pad)
    size += len(data) + pad
    return len(views) - 1


def add_acc(arr, ctype, kind, minmax=False):
    a = {'bufferView': add_view(arr.tobytes()), 'componentType': ctype,
         'count': len(arr) if kind != 'SCALAR' else arr.size, 'type': kind}
    if minmax:
        a['min'], a['max'] = arr.min(0).tolist(), arr.max(0).tolist()
    accs.append(a)
    return len(accs) - 1


def add_mat(img=None):
    m = {'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': 1},
         'extensions': {'KHR_materials_unlit': {}}}
    if img is not None:
        bio = io.BytesIO()
        img.save(bio, 'WEBP', quality=88, alpha_quality=95, method=6)
        images.append({'bufferView': add_view(bio.getvalue()), 'mimeType': 'image/webp'})
        textures.append({'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': len(images) - 1}}})
        m['pbrMetallicRoughness']['baseColorTexture'] = {'index': len(textures) - 1}
        m['alphaMode'], m['alphaCutoff'] = 'MASK', 0.45
    materials.append(m)
    return len(materials) - 1


def add_node(name, prim):
    meshes.append({'primitives': [prim]})
    nodes.append({'name': name, 'mesh': len(meshes) - 1})


for side, label in ((1, 'right'), (-1, 'left')):
    h = surface(side)
    for top, face in ((True, 'top'), (False, 'under')):
        img = picture(side, top)
        P, T, I = sheet(side, img.getchannel('A'), h, top)
        add_node('wing_%s_%s' % (label, face), {
            'attributes': {'POSITION': add_acc(P, 5126, 'VEC3', True), 'TEXCOORD_0': add_acc(T, 5126, 'VEC2')},
            'indices': add_acc(I, 5125, 'SCALAR'), 'material': add_mat(img)})
        print(label, face, len(I), 'triangles')

P, C, I = body()
add_node('body', {'attributes': {'POSITION': add_acc(P, 5126, 'VEC3', True), 'COLOR_0': add_acc(C, 5126, 'VEC3')},
                  'indices': add_acc(I, 5125, 'SCALAR'), 'material': add_mat()})
print('body', len(I), 'triangles')

g = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}],
     'extensionsUsed': ['KHR_materials_unlit', 'EXT_texture_webp'], 'extensionsRequired': ['EXT_texture_webp'],
     'nodes': nodes, 'meshes': meshes, 'materials': materials, 'textures': textures, 'images': images,
     'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}],
     'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': size}]}
head = json.dumps(g, separators=(',', ':')).encode()
head += b' ' * ((4 - len(head) % 4) % 4)
data = b''.join(chunks)
with open(OUT, 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(head) + 8 + len(data)))
    f.write(struct.pack('<I4s', len(head), b'JSON') + head)
    f.write(struct.pack('<I4s', len(data), b'BIN\0') + data)
print('size', (12 + 16 + len(head) + len(data)) // 1024, 'KB; hinge x', ROOT_X)
