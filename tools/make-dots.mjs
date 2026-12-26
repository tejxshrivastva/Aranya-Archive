// Turns a 3D model (.glb) into the small dot file the home page draws.
//   node tools/make-dots.mjs <model.glb> <name> [dots]  ->  assets/dots/<name>.bin   (30000 dots; the bonsai uses 48000)
// (macOS: uses `sips` to open the model's colour picture.)
// File: 10-byte header (float32 dot spacing), then 10 bytes a dot: int16 x y z, int8 normal x y z, uint8 brightness.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [, , file, name] = process.argv;
if (!file || !name) { console.error('usage: node tools/make-dots.mjs <model.glb> <name>'); process.exit(1); }
const COUNT = Number(process.argv[4]) || 30000;
const STRETCH = 1.5;     // stored as position / STRETCH, so wide shapes can stand as tall as narrow ones (dots.js multiplies it back)

const buf = fs.readFileSync(file);
const jsonLength = buf.readUInt32LE(12);
const gltf = JSON.parse(buf.subarray(20, 20 + jsonLength).toString('utf8'));
const binStart = 20 + jsonLength + 8;
const view = (i) => {
  const v = gltf.bufferViews[i];
  return buf.subarray(binStart + (v.byteOffset || 0), binStart + (v.byteOffset || 0) + v.byteLength);
};
const accessor = (i) => {
  const a = gltf.accessors[i], v = gltf.bufferViews[a.bufferView];
  const Type = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType];
  const size = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type];
  if (v.byteStride && v.byteStride !== size * Type.BYTES_PER_ELEMENT) throw new Error('interleaved model not supported');
  const start = binStart + (v.byteOffset || 0) + (a.byteOffset || 0);
  const bytes = buf.buffer.slice(buf.byteOffset + start, buf.byteOffset + start + a.count * size * Type.BYTES_PER_ELEMENT);
  return new Type(bytes);
};

const prim = gltf.meshes[0].primitives[0];
const pos = accessor(prim.attributes.POSITION);
const nrm = accessor(prim.attributes.NORMAL);
const uv = accessor(prim.attributes.TEXCOORD_0);
const idx = accessor(prim.indices);

/* colour picture -> brightness */
const material = gltf.materials[prim.material];
const image = gltf.images[gltf.textures[material.pbrMetallicRoughness.baseColorTexture.index].source];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dots-'));
const jpg = path.join(tmp, 'colour.jpg'), bmp = path.join(tmp, 'colour.bmp');
fs.writeFileSync(jpg, view(image.bufferView));
execFileSync('sips', ['-Z', '2048', '-s', 'format', 'bmp', jpg, '--out', bmp], { stdio: 'ignore' });
const pic = fs.readFileSync(bmp);
fs.rmSync(tmp, { recursive: true, force: true });
const dataAt = pic.readUInt32LE(10), width = pic.readInt32LE(18), rawHeight = pic.readInt32LE(22);
const height = Math.abs(rawHeight), bytesPerPixel = pic.readUInt16LE(28) / 8;
const rowBytes = Math.ceil(width * bytesPerPixel / 4) * 4;
function brightness(u, v) {
  const x = Math.min(width - 1, Math.max(0, Math.floor((u - Math.floor(u)) * width)));
  let y = Math.min(height - 1, Math.max(0, Math.floor((v - Math.floor(v)) * height)));
  if (rawHeight > 0) y = height - 1 - y;                       // BMP rows usually run bottom-up
  const o = dataAt + y * rowBytes + x * bytesPerPixel;
  return 0.0722 * pic[o] + 0.7152 * pic[o + 1] + 0.2126 * pic[o + 2];
}

/* size: centred, every shape the same height unless it is very wide */
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) {
  if (pos[i + k] < min[k]) min[k] = pos[i + k];
  if (pos[i + k] > max[k]) max[k] = pos[i + k];
}
const mid = [0, 1, 2].map((k) => (min[k] + max[k]) / 2);
let radius = 0;
for (let i = 0; i < pos.length; i += 3) radius = Math.max(radius, Math.hypot(pos[i] - mid[0], pos[i + 2] - mid[2]));
const scale = 0.999 / Math.max(radius * 0.72, (max[1] - min[1]) / 2);

/* scatter over the surface, big faces getting more */
const faces = idx.length / 3;
const areas = new Float64Array(faces);
let total = 0;
for (let f = 0; f < faces; f++) {
  const a = idx[f * 3] * 3, b = idx[f * 3 + 1] * 3, c = idx[f * 3 + 2] * 3;
  const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
  const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
  total += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
  areas[f] = total;
}
let seed = 7;
const random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const candidates = [];
for (let n = 0; n < COUNT * 7; n++) {
  const target = random() * total;
  let lo = 0, hi = faces - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (areas[m] < target) lo = m + 1; else hi = m; }
  const [a, b, c] = [idx[lo * 3], idx[lo * 3 + 1], idx[lo * 3 + 2]];
  const r = Math.sqrt(random()), s = random();
  const w = [1 - r, r * (1 - s), r * s];
  const mix = (arr, size, k) => w[0] * arr[a * size + k] + w[1] * arr[b * size + k] + w[2] * arr[c * size + k];
  const p = [0, 1, 2].map((k) => (mix(pos, 3, k) - mid[k]) * scale);
  const q = [0, 1, 2].map((k) => mix(nrm, 3, k));
  const len = Math.hypot(...q) || 1;
  candidates.push({ p, n: q.map((v) => v / len), l: brightness(mix(uv, 2, 0), mix(uv, 2, 1)) });
}

/* keep evenly spaced ones, so the dots never clump */
function thin(spacing) {
  const grid = new Map(), kept = [];
  for (const d of candidates) {
    const c = d.p.map((v) => Math.floor(v / spacing));
    let clash = false;
    for (let x = -1; x <= 1 && !clash; x++) for (let y = -1; y <= 1 && !clash; y++) for (let z = -1; z <= 1 && !clash; z++) {
      for (const e of grid.get(`${c[0] + x},${c[1] + y},${c[2] + z}`) || []) {
        if (Math.hypot(d.p[0] - e.p[0], d.p[1] - e.p[1], d.p[2] - e.p[2]) < spacing) { clash = true; break; }
      }
    }
    if (clash) continue;
    const key = c.join(',');
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(d);
    kept.push(d);
  }
  return kept;
}
let low = 0.001, high = 0.08, best = null, spacing = 0;
for (let i = 0; i < 9; i++) {
  const m = (low + high) / 2, kept = thin(m);
  if (kept.length >= COUNT) { low = m; best = kept; spacing = m; } else high = m;
}
if (!best) throw new Error('could not place enough dots');
for (let i = best.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [best[i], best[j]] = [best[j], best[i]]; }
const dots = best.slice(0, COUNT).sort((a, b) => a.p[1] - b.p[1]);   // bottom to top: shapes flow into each other

const sorted = dots.map((d) => d.l).sort((a, b) => a - b);
const dark = sorted[Math.floor(COUNT * 0.03)], light = sorted[Math.floor(COUNT * 0.97)];

const out = Buffer.alloc(10 + COUNT * 10);
out.writeFloatLE(spacing, 0);
dots.forEach((d, i) => {
  const o = 10 + i * 10;
  d.p.forEach((v, k) => out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v / STRETCH)) * 32767), o + k * 2));
  d.n.forEach((v, k) => out.writeInt8(Math.round(v * 127), o + 6 + k));
  out.writeUInt8(Math.round(255 * Math.max(0, Math.min(1, (d.l - dark) / Math.max(1, light - dark)))), o + 9);
});
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'dots');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, `${name}.bin`), out);
// phones load a second file holding every other dot
fs.writeFileSync(path.join(dir, `${name}-half.bin`), Buffer.concat([out.subarray(0, 10), ...dots.map((d, i) => out.subarray(10 + i * 10, 20 + i * 10)).filter((_, i) => i % 2 === 0)]));
console.log(name, 'spacing', spacing.toFixed(4), 'size', (out.length / 1024).toFixed(0) + ' KB');
