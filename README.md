# Aranya Archive

A botanical storefront — *living art for the modern sanctuary*. A white hero, then big
cut-out plants on a plain white page, laid out in a staggered zig-zag, with a liquid-glass details card that
appears right above a plant when you hover it. Framework-free static website. No build step,
no dependencies.

## Pages (5)

| File | Page | Contents |
|------|------|----------|
| `index.html`     | Home      | Hero + Botanicals catalog (44 plants) with category filter & search |
| `seeds.html`     | Seeds     | The Seed Vault (16 items) |
| `vessels.html`   | Vessels   | Artisanal Vessels (12 items) |
| `pedestals.html` | Pedestals | Display Pedestals (12 items) |
| `care.html`      | Care      | Botanical Care essentials (8 items) |

## Features

- **Three views**, switched with the **Cards · Honeycomb · Scatter** control above the products (your choice is remembered):
  **Cards** (default) — the original grid of frosted-glass product cards on the sage canvas;
  **Honeycomb** — a wall of hexagonal oak cells like a honeycomb shelf, one big plant standing on the floor of each
  cell; **Scatter** — the staggered zig-zag of loose plants. The wood is drawn in SVG behind the plants (`honeyCell()` in
  `assets/js/app.js`: oak-grain frame, lit floor, darker ceiling and walls, a soft shadow on the wall; `assets/oak.webp`
  is the generated grain texture)
- **Spacious by design** — Honeycomb uses **3 columns** on desktop (2 for a very short list), **2 on tablets, 1 on phones**, so
  cells and plants stay large (cell radius up to 300 px; plants are sized to the cell's opening and never taller than it).
  Neighbouring columns are offset by half a cell like a real honeycomb. Botanicals (44) → 3 × 15, Seeds (16) → 3 × 6,
  Vessels / Pedestals (12) → 3 × 4, Care (8) → 3 × 3. Search and filters re-flow it live
- **3D feel** — a gentle sway, pointer-driven 3D tilt and a light scroll-depth parallax; each plant
  rises out of the page the first time it scrolls into view. (No shadows — flat cut-outs don't take them well.)
- **Hover-only glass cards** — nothing is shown but the plants until you hover one; a pentagon
  "callout" then floats right above it, pointing at the crown (name, description, light/water
  sliders, category, price, ♥ and Add to bag). Tap a plant on touch screens, or focus it with the
  keyboard; Esc / clicking away closes it. The card always stays fully on screen: above the plant if
  it fits, otherwise underneath, otherwise slid over the plant
- **Liquid-glass material** — translucent, blurred, glossy, with specular highlights, inner glow
  and soft shadow — used for the cards, buttons and the bag (`--glass-fill` in `styles.css`)
- **3D hero plant** (home page) — a potted monstera stands at the right of the big "Aranya Archive" name, left side
  empty. It is split into two layers: the **pot** is drawn behind the name and the **leaves** in front of it, so the
  leaves overlap the letters. It doesn't turn by itself; the leaves stay still (the sway is switched off: `ampU` in `hero3d.js`; set it to 0.03 to bring the gentle wave back), and the plant moves on its own scroll-parallax layer. **Drag it** and it spins on its
  vertical axis and is pulled sideways with your hand, then springs back. The vertical angle is **locked** (resting camera angle 1°, so only a thin strip of soil shows);
  change it only in placement mode. Built with a small self-hosted three.js bundle (`assets/vendor/three-plant.min.js`), set up in
  `assets/js/hero3d.js`. Phones / data-saver get lighter models. Rendering pauses once the hero scrolls away
- **Placement mode** — open the home page with `?place` (e.g. `index.html?place`): drag the plant to turn it and tilt the view up / down (free, like a 3D viewer — placement mode only);
  hold Shift (or pick Move) to drag it to a new place; scroll or `+` / `−` to resize; arrow keys nudge. A panel shows the exact numbers (`x`, `y`, `size`, `yaw`, `pitch`);
  paste or screenshot them and put them in `PLACEMENT` at the top of `hero3d.js`
- **Category filter + search** (home page)
- **Wishlist hearts** — persist across pages via `localStorage`
- **Add-to-bag cart drawer** — quantity steppers, running total, persists across pages
- **WhatsApp checkout** — "Confirm Order" opens a pre-filled order message to `+91 93997 34130`
- **Newsletter / consultation** email field in the footer (front-end acknowledgement only)
- **Responsive** — zig-zag chains of 5 → 4 → 2 plants, hamburger menu on mobile
- Respects `prefers-reduced-motion`

## Structure

```
Aranya Archive/
├── index.html  seeds.html  vessels.html  pedestals.html  care.html
├── assets/
│   ├── css/styles.css        # all styling + design tokens
│   ├── js/app.js             # product data, zig-zag layout, hover cards, cart, wishlist, checkout
│   ├── js/hero3d.js          # hero 3D plant (model-viewer)
│   ├── models/               # leaves.glb + pot.glb (+ -lite copies), plant-*.webp textures
│   ├── vendor/               # three-plant.min.js (three.js subset, self-hosted)
│   ├── logo-leaf.png  favicon.png  thumbnail.png
└── media/
    ├── hero/hero.mp4         # (not used by the current hero)
    └── products/*.webp       # 92 product images
```

Product data (names, prices, descriptions, care levels) lives in the arrays at the top of
`assets/js/app.js` — edit there to change the catalog. The `GEOM` table just below them records,
for each cut-out image, where the crown, base and silhouette sit (used to aim the hover card and
shape the hover area) — add a row if you add a product image.

Tweak the field in `layoutField()`: `m` = columns, `P` = plant size (as a share of the column),
`rowH` = vertical spacing between plants in a column.

## Running locally

Open `index.html` directly, or serve the folder (needed for the hero video on some browsers):

```bash
cd "Aranya Archive"
python3 -m http.server 4620
```

Then visit http://localhost:4620.

## Deploying

Upload the whole `Aranya Archive` folder to any static host (Netlify, Vercel, GitHub Pages,
Cloudflare Pages, or plain shared hosting). No configuration required.

## To change the WhatsApp order number

Edit `WHATSAPP_NUMBER` near the top of `assets/js/app.js` (currently `919399734130`,
country-code + number, no `+` or spaces).

## The 3D model

The source GLB from Meshy was 83 MB (2M triangles, 4K textures). It was split by colour into the **leaves/stems** and the
**pot/soil**, each simplified (leaves 0.95M triangles, pot 0.16M; 0.47M / 0.09M for the `-lite` phone copies, texture seams
locked) and meshopt-compressed with high-precision quantisation (glTF-Transform). The three textures are shared, WebP at
2048 px (`plant-color`, `plant-mr`, `plant-normal`). About 8.7 MB in total for desktop, 5.5 MB for phones. Compared side by
side with the original it is visually the same at hero size and very close even zoomed in several times. Keep the original
GLB out of the repo.
