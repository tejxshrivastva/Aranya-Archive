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

- **Zig-zag plant field** — the page width is split into equal columns (4 / 3 / 2 on desktop /
  tablet / phone); every plant sits centred in its column and neighbouring columns are shifted by
  half a row (up, down, up, down…), so each row zig-zags across the page with clear gaps and no
  empty patches. Laid out by `layoutField()` in `assets/js/app.js`
- **3D feel** — a gentle sway, pointer-driven 3D tilt and a light scroll-depth parallax; each plant
  rises out of the page the first time it scrolls into view. (No shadows — flat cut-outs don't take them well.)
- **Hover-only glass cards** — nothing is shown but the plants until you hover one; a pentagon
  "callout" then floats right above it, pointing at the crown (name, description, light/water
  sliders, category, price, ♥ and Add to bag). Tap a plant on touch screens, or focus it with the
  keyboard; Esc / clicking away closes it. The card always stays fully on screen: above the plant if
  it fits, otherwise underneath, otherwise slid over the plant
- **Liquid-glass material** — translucent, blurred, glossy, with specular highlights, inner glow
  and soft shadow — used for the cards, buttons and the bag (`--glass-fill` in `styles.css`)
- **3D hero plant** (home page) — a potted monstera (`assets/models/monstera.glb`) stands right behind the
  big "Aranya Archive" name, centre-to-right with the left side empty, slowly turning (drag to turn it).
  Rendered by Google's `<model-viewer>`, self-hosted in `assets/vendor/` (no CDN); set up in
  `assets/js/hero3d.js`. The render pauses once the hero scrolls away. Phones / data-saver get the lighter
  `monstera-lite.glb`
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
│   ├── models/               # monstera.glb (8.4 MB), monstera-lite.glb (5.4 MB)
│   ├── vendor/               # model-viewer + meshopt decoder (self-hosted)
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

The source GLB from Meshy was 83 MB (2M triangles, 4K textures). It was compressed with
[glTF-Transform](https://gltf-transform.dev): redundant data removed, textures re-encoded to WebP at 2048 px
(quality 92, normal map slightly higher), vertices quantised at high precision and meshopt-compressed, and the mesh
simplified to 1M triangles (`monstera.glb`, 8.4 MB) or 0.5M (`monstera-lite.glb`, 5.4 MB, for phones), with texture seams
locked. Compared side by side with the original it is visually the same at hero size, and very close even when zoomed
in several times. Keep the original GLB out of the repo.
