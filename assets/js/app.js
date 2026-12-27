/* =========================================================================
   ARANYA ARCHIVE — Storefront
   Framework-free application logic (data, catalog, wishlist, cart, checkout).
   Each page sets window.ARANYA_PAGE before loading this script.
   ========================================================================= */
(function () {
  'use strict';

  var WHATSAPP_NUMBER = '919399734130';

  /* ---------------------------------------------------------------------
     DATA
     --------------------------------------------------------------------- */
  var CATS = [
    ['all', 'All'],
    ['succulents', 'Succulents & Cacti'],
    ['foliage', 'Signature Foliage'],
    ['florals', 'Florals & Blooms'],
    ['trees', 'Trees & Bonsai'],
    ['vines', 'Vines & Climbers'],
    ['aquatic', 'Aquatic Flora']
  ];

  // [id, name, category, price, description, light(1-3), water(1-3)]
  var PLANTS = [
    [1, 'Classic Desert Rose', 'succulents', 2900, 'A sculptural, swollen-caudex bloom from the Sahel and Arabia', 3, 1],
    [2, 'Thick-Trunk Desert Rose', 'succulents', 4380, 'Bonsai-thick trunk prized across East African gardens', 3, 1],
    [3, 'Multi-Petal Grafted Adenium', 'succulents', 5700, 'A Thai graft crowned with layered, ruffled petals', 3, 1],
    [4, 'San Pedro Pillar Cactus', 'succulents', 3380, 'Fast-growing green column native to the Peruvian Andes', 3, 1],
    [5, 'Golden Barrel Cactus', 'succulents', 3960, 'Golden-spined globe from the deserts of central Mexico', 3, 1],
    [6, 'Trailing Fishbone Cactus', 'succulents', 2480, 'Zig-zag trailing stems from the Mexican rainforest floor', 2, 2],
    [7, 'Echeveria Rosette Succulent', 'succulents', 1360, 'A tight, powder-blue rosette from semi-desert Mexico', 3, 1],
    [8, 'Spiky Haworthia Succulent', 'succulents', 1280, 'Windowed, spiky-tipped rosettes native to South Africa', 2, 1],
    [9, 'Jade Plant', 'succulents', 1780, 'Glossy coin-shaped leaves on a South African classic', 2, 1],
    [10, 'Classic Upright Snake Plant', 'foliage', 2300, 'Architectural sword leaves from West Africa', 2, 1],
    [11, 'Braided Cylindrical Snake Plant', 'foliage', 2960, 'Braided cylindrical spears woven from Angolan stock', 2, 1],
    [12, "Dwarf Bird's Nest Snake Plant", 'foliage', 1520, 'A compact, nest-like rosette from the Congo basin', 1, 1],
    [13, 'Broadleaf Petra Croton', 'foliage', 2640, 'Fire-toned broad leaves from Southeast Asia', 3, 2],
    [14, 'Narrow-Leaf Zanzibar Croton', 'foliage', 2580, 'Slender flame-coloured leaves from the East African coast', 3, 2],
    [15, 'Trailing Golden Pothos', 'foliage', 1440, 'A marbled, easy-going trailing vine from the Solomon Islands', 2, 2],
    [16, 'Oversized Moss Pole Pothos', 'foliage', 4680, 'A fenestrated climber trained tall up a moss pole', 2, 2],
    [42, 'Rare Variegated Monstera', 'foliage', 8400, 'White-marbled fenestrations make this a Southeast Asian rarity', 2, 2],
    [44, 'Silver Satin Pothos', 'foliage', 2360, 'Silver-dusted heart-shaped leaves trailing from Southeast Asia', 2, 2],
    [17, 'Classic Long-Stem Rose', 'florals', 2180, 'The timeless long-stemmed bloom of the Persian gardens', 3, 3],
    [18, 'Climbing Rose Vine', 'florals', 3120, 'Trained climbing canes on a classic European cultivar', 3, 3],
    [19, 'Miniature Potted Rose', 'florals', 1380, 'A petite, generous repeat-bloomer bred in China', 3, 2],
    [20, 'Classic Single-Petal Hibiscus', 'florals', 1960, 'Wide, open single blooms from tropical Asia', 3, 3],
    [21, 'Ruffled Double-Bloom Hibiscus', 'florals', 2480, 'A ruffled double flower straight from the Pacific isles', 3, 3],
    [22, 'Classic White Frangipani', 'florals', 4200, 'Fragrant white plumeria native to Central America', 3, 2],
    [23, 'Sunset Red Frangipani', 'florals', 4920, 'Warm sunset-red plumeria from the Caribbean', 3, 2],
    [24, 'Potted Bougainvillea Shrub', 'florals', 2760, 'Papery magenta bracts brought from coastal Brazil', 3, 2],
    [25, 'Climbing Bougainvillea Vine', 'florals', 3440, 'A vigorous flowering climber from South America', 3, 2],
    [26, 'Star-Bloom Clematis', 'florals', 2920, 'A star-flowered climber from temperate Asia', 2, 3],
    [27, 'Exotic Passion Flower Vine', 'florals', 3300, 'The intricate passiflora crown of South America', 3, 3],
    [28, 'Indoor Banyan Sapling', 'trees', 3780, 'An aerial-rooted fig from the Indian subcontinent', 2, 2],
    [29, 'Banyan Aerial Root Bonsai', 'trees', 11800, 'Aged aerial roots on an Indian subcontinent icon', 2, 2],
    [30, 'Miniature Baobab Desk Plant', 'trees', 6400, 'A swollen bottle-trunk tree native to Madagascar', 3, 1],
    [31, 'Dwarf Fruiting Lemon Tree', 'trees', 5300, 'A fragrant, fruiting Mediterranean dwarf for indoors', 3, 2],
    [32, 'Wood Apple Garden Sapling', 'trees', 3080, 'A hardy bael sapling from the Indian subcontinent', 3, 2],
    [33, 'Classic Upright Bonsai', 'trees', 8600, 'The formal upright form of the Japanese tradition', 2, 2],
    [34, 'Weeping Cascade Bonsai', 'trees', 13600, 'The cascading cliff style of the Japanese tradition', 2, 2],
    [43, 'Ficus Audrey Tree', 'trees', 5300, 'A velvety-leaved banyan cousin from the Indian subcontinent', 3, 2],
    [35, 'Bush-Trimmed Lemon Vine', 'vines', 2360, 'Bush-trained citrus from the tropical Americas', 3, 2],
    [36, 'Climbing Trellis Lemon Vine', 'vines', 2840, 'A trellised citrus vine from the tropical Americas', 3, 2],
    [40, 'Dwarf Papyrus Grass', 'aquatic', 1960, 'Feathery umbrella reed heads from the Nile wetlands', 2, 3],
    [38, 'White Water Lily', 'aquatic', 3380, 'A serene white cupped bloom of temperate wetlands', 3, 3],
    [39, 'Potted Pond Lotus', 'aquatic', 4560, 'The sacred pink lotus of East Asian waters', 3, 3],
    [37, 'Pink Water Lily', 'aquatic', 3520, 'A pink floating bloom from Southern Asian ponds', 3, 3],
    [41, 'Blue Water Iris', 'aquatic', 2280, 'A blue marginal iris from the Eurasian marshes', 2, 3]
  ];

  // [id, name, price, description]
  var SEEDS = [
    ['sd1', 'Heirloom Desert Rose Seeds', 760, 'Caudex-forming heirloom stock gathered from the Sahel'],
    ['sd2', 'Monstera Deliciosa Spores', 880, 'Fresh, viable aroid seed for split-leaf climbers'],
    ['sd3', 'Sacred White Lotus Seeds', 720, 'Scarified pond-lotus seed, primed to sprout'],
    ['sd4', 'Japanese Maple Bonsai Seeds', 960, 'Cold-stratified acer seed for delicate bonsai'],
    ['sd5', 'Giant Bird of Paradise Seeds', 800, 'Towering Strelitzia nicolai for bold foliage'],
    ['sd6', 'Variegated Zanzibar Croton Seeds', 1040, 'Grows into fiery, flame-toned foliage'],
    ['sd7', 'Blue Agave Succulent Seeds', 600, 'The blue-form tequilana for arid gardens'],
    ['sd8', 'Wildflower & Pollinator Scatter Mix', 520, 'A thirty-species meadow mix that feeds pollinators'],
    ['sd9', 'Black Bat Flower Seeds', 1120, 'The rare and dramatic Tacca chantrieri'],
    ['sd10', 'Pitcher Plant Spores', 1000, 'Carnivorous Nepenthes for the curious grower'],
    ['sd11', 'Queen Victoria Agave Seeds', 840, 'Sprouts into a geometric, compact rosette'],
    ['sd12', 'Weeping Fig Seeds', 640, 'Classic Ficus benjamina for graceful indoor trees'],
    ['sd13', 'Madagascar Jewel Seeds', 720, 'Patterned Euphorbia leuconeura foliage'],
    ['sd14', 'Silver Dollar Eucalyptus Seeds', 680, 'Fragrant silver cinerea, lovely as cut foliage'],
    ['sd15', 'String of Pearls Seeds', 760, 'Trailing senecio beads for hanging pots'],
    ['sd16', 'Split-Leaf Philodendron Seeds', 800, 'A monstera-type climber grown from seed']
  ];

  var VESSELS = [
    ['vs1', 'Traditional Heavy Brass Uruli', 7200, 'Hand-beaten Kerala brass with a warm mirror shine'],
    ['vs2', 'Jaipur Blue Pottery Planter', 4400, 'Quartz-fired cobalt glaze, painted by Jaipur artisans'],
    ['vs3', 'Mughal-Carved White Marble Pot', 10800, 'Hand-chiselled Makrana marble with jali fretwork'],
    ['vs4', 'Silver-Inlaid Bidriware Cachepot', 9600, 'Blackened Bidar alloy inlaid with pure silver'],
    ['vs5', 'Classic Chinoiserie Porcelain Basin', 6200, 'Blue-and-white fine porcelain, hand-illustrated'],
    ['vs6', 'Hammered Copper Floor Planter', 6800, 'Dimpled solid copper that ages to a living patina'],
    ['vs7', 'Antiqued Bronze Lotus Bowl', 5800, 'Lost-wax cast bronze with petal-formed sides'],
    ['vs8', 'Hand-Painted Madhubani Terracotta Pot', 3500, 'Breathable terracotta with Mithila folk motifs'],
    ['vs9', 'Ornate Meenakari Enamel Planter', 8400, 'Jewel-toned enamel fired over engraved metal'],
    ['vs10', 'Carved Soapstone Pedestal Bowl', 5200, 'Footed bowl carved from a single soapstone block'],
    ['vs11', 'Glazed Celadon Lotus Pot', 4700, 'Jade celadon glaze with a fine crackle finish'],
    ['vs12', 'Embossed Brass Temple Cylinder', 6100, 'Repoussé brass with hand-raised temple relief']
  ];

  var PEDESTALS = [
    ['pd1', 'Mid-Century Forged Iron Floor Stand', 6800, 'Tapered tripod legs hand-forged in blackened iron'],
    ['pd2', 'Minimalist Solid Oak Elevation Stool', 5200, 'An oiled solid-oak riser for a statement plant'],
    ['pd3', 'Adjustable Matte Black Display Pedestal', 7800, 'A height-set column in matte black steel'],
    ['pd4', 'Trailing Plant Wall Trellis', 3600, 'A modular grid for climbing and trailing vines'],
    ['pd5', 'Brushed Steel Tiered Stand', 8400, 'Three brushed-steel levels for a plant cluster'],
    ['pd6', 'Carved Walnut Plinth', 10400, 'A solid, hand-turned walnut display base'],
    ['pd7', 'Floating Acrylic Wall Shelf', 3300, 'An invisible-mount ledge for a single specimen'],
    ['pd8', 'Tension-Mounted Window Trellis', 3960, 'A no-drill frame for a sunny window climber'],
    ['pd9', 'Matte White Fluted Column', 9200, 'A classical ribbed pillar finished in matte white'],
    ['pd10', 'Geometric Wire Tabletop Stand', 3040, 'A powder-coated wire frame for tabletop pots'],
    ['pd11', 'Low Teak Wood Base', 4480, 'A weathered teak slab riser, low and grounding'],
    ['pd12', 'Hanging Macramé & Brass Sling', 2760, 'Hand-knotted macramé finished with a brass ring']
  ];

  var CARE = [
    ['cr1', 'Liquid Seaweed Root Elixir', 1080, 'A kelp-rich biostimulant for vigorous roots'],
    ['cr2', 'Slow-Release Nitrogen Pellets', 840, 'A steady ninety-day feed for lush growth'],
    ['cr3', 'Organic Bloom Booster Concentrate', 960, 'A phosphorus-forward formula for more blooms'],
    ['cr4', 'Houseplant Daily Foliage Mist', 720, 'Raises humidity and leaves a soft leaf shine'],
    ['cr5', 'Cold-Pressed Neem Oil Treatment', 900, 'A natural guard against pests and fungus'],
    ['cr6', 'Diatomaceous Earth Soil Shield', 640, 'A food-grade barrier against soil pests'],
    ['cr7', 'Premium Aroid Chunky Soil Mix', 1360, 'Bark, pumice and coco for airy, happy roots'],
    ['cr8', 'Volcanic Pumice Aeration Stones', 780, 'Porous stone for sharp root-zone drainage']
  ];

  var LIGHT_TEXT = ['', 'Low light', 'Bright indirect', 'Full sun'];
  var WATER_TEXT = ['', 'Sparing', 'Weekly', 'Keep moist'];

  var CAT_NOUN = { seeds: 'Seeds', vessels: 'Vessels', pedestals: 'Pedestals', care: 'Care' };

  /* ---------------------------------------------------------------------
     HELPERS
     --------------------------------------------------------------------- */
  function fINR(n) { return '₹' + Number(n).toLocaleString('en-IN'); }
  function catLabel(c) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i][0] === c) return CATS[i][1];
    return c;
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------------------------------------------------------------------
     PERSISTENT STATE (localStorage so bag + wishlist survive navigation)
     --------------------------------------------------------------------- */
  var LS_BAG = 'aranya.bag', LS_WISH = 'aranya.wishlist';
  function loadJSON(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v && typeof v === 'object' ? v : fallback; }
    catch (e) { return fallback; }
  }
  function cleanBag(b) {                       // saved bags come from the browser or the database: trust only small whole numbers
    Object.keys(b).forEach(function (k) {
      var q = b[k] && Math.floor(Number(b[k].qty));
      if (!(q > 0)) delete b[k]; else { b[k].qty = Math.min(q, 99); b[k].price = Number(b[k].price) || 0; }
    });
    return b;
  }
  function saveJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
    if (key === LS_BAG || key === LS_WISH) emit('aranya:change');   // account.js saves it to the profile
  }
  function emit(name, detail) { window.dispatchEvent(new CustomEvent(name, { detail: detail })); }

  var bag = cleanBag(loadJSON(LS_BAG, {}));      // { id: {id,name,price,qty} }
  var wishlist = loadJSON(LS_WISH, {}); // { id: true }
  var bagOpen = false;
  var activeCategory = 'all';
  var searchTerm = '';
  var addedTimers = {};
  var added = {}; // transient "Added ✓" flashes

  /* ---------------------------------------------------------------------
     CATALOG RENDERING
     --------------------------------------------------------------------- */
  var page = window.ARANYA_PAGE || 'home';
  var gridEl, chipsEl, searchInput, countEl;

  var KINDS = {                                   // the five collections
    botanicals: { label: 'Botanicals', href: 'index.html#catalog' },
    vessels:    { label: 'Vessels',    href: 'vessels.html',    data: VESSELS,   prefix: 'vessel-',   v: '?v=3' },
    seeds:      { label: 'Seeds',      href: 'seeds.html',      data: SEEDS,     prefix: 'seed-',     v: '?v=3' },
    pedestals:  { label: 'Pedestals',  href: 'pedestals.html',  data: PEDESTALS, prefix: 'pedestal-', v: '?v=5' },
    care:       { label: 'Care',       href: 'care.html',       data: CARE,      prefix: 'care-',     v: '?v=3' }
  };
  function plantItem(r) {
    return {
      id: r[0], kind: 'botanicals', cat: r[2], name: r[1], price: r[3],
      img: 'media/products/plant-' + r[0] + '.webp?v=4',   // bump when pictures are replaced
      catLabel: catLabel(r[2]), desc: r[4],
      light: r[5], water: r[6],
      lightText: LIGHT_TEXT[r[5]], waterText: WATER_TEXT[r[6]],
      hasCare: true
    };
  }
  function goodsItem(kind, r) {
    var k = KINDS[kind];
    return {
      id: r[0], kind: kind, cat: kind, name: r[1], price: r[2],
      img: 'media/products/' + k.prefix + r[0] + '.webp' + k.v,
      catLabel: CAT_NOUN[kind], desc: r[3], hasCare: false
    };
  }
  function kindItems(kind) {
    return kind === 'botanicals' ? PLANTS.map(plantItem) : KINDS[kind].data.map(function (r) { return goodsItem(kind, r); });
  }
  function findProduct(id) {
    for (var kind in KINDS) {
      var list = kindItems(kind);
      for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(id)) {
        var it = list[i];
        it.fit = fitStyle(it);
        return it;
      }
    }
    return null;
  }
  function itemURL(id) { return 'product.html?id=' + encodeURIComponent(id); }

  function currentList() {
    if (page === 'home') {
      return filterSearch(kindItems('botanicals').filter(function (it) { return activeCategory === 'all' || it.cat === activeCategory; }));
    }
    return KINDS[page] ? filterSearch(kindItems(page)) : [];
  }

  function filterSearch(items) {
    if (!searchTerm) return items;
    var q = searchTerm.toLowerCase();
    return items.filter(function (it) {
      return it.name.toLowerCase().indexOf(q) !== -1 ||
             (it.desc && it.desc.toLowerCase().indexOf(q) !== -1) ||
             (it.catLabel && it.catLabel.toLowerCase().indexOf(q) !== -1);
    });
  }

  /* Light / Water slider: where the dot sits on the track for level 1, 2, 3 */
  var DOT_POS = [0, 0.16, 0.5, 0.84];
  function specRow(kind, label, level, text) {
    return '<div class="zz__spec-row zz__spec-row--' + kind + '" title="' + esc(label + ': ' + text) + '">' +
      '<span class="zz__spec-label">' + label + '</span>' +
      '<span class="zz__track" style="--v:' + DOT_POS[level] + '" aria-hidden="true"><i></i></span>' +
      '<span class="zz__spec-val">' + esc(text) + '</span>' +
    '</div>';
  }

  var HEART = '<svg width="16" height="16" viewBox="0 0 24 24" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"></path></svg>';

  /* Where each cut-out sits inside its square image, in thousandths:
     [crownX, top, bottom, footX, footWidth, left, right].
     Used to aim the hover card at the crown, ground the shadow under the base and
     shape the hover area to the plant's silhouette. */
  var GEOM = {
    1:[378,159,943,501,262,189,839], 2:[637,222,938,454,492,117,887], 3:[551,154,947,501,445,136,876], 4:[504,134,943,499,274,358,641],
    5:[511,268,932,505,404,233,764], 6:[428,78,893,777,54,129,872], 7:[491,341,917,498,299,203,796], 8:[480,262,905,496,271,218,786],
    9:[362,195,947,467,282,154,870], 10:[523,100,959,507,236,287,737], 11:[497,139,925,500,232,383,616], 12:[468,267,924,493,276,175,851],
    13:[648,126,959,494,286,112,887], 14:[339,100,962,506,207,157,857], 15:[472,126,945,381,91,195,847], 16:[458,82,968,491,239,280,692],
    17:[512,129,957,511,220,321,701], 18:[590,96,938,469,241,217,754], 19:[436,304,947,482,305,141,837], 20:[431,167,950,514,278,159,849],
    21:[491,142,950,501,274,126,892], 22:[349,143,964,501,218,116,887], 23:[609,128,957,488,270,89,888], 24:[251,270,951,494,228,125,945],
    25:[568,96,951,478,189,241,766], 26:[468,107,962,489,208,241,734], 27:[578,116,966,482,317,112,842], 28:[528,179,949,461,314,89,861],
    29:[465,291,904,484,507,146,887], 30:[489,199,929,451,291,153,764], 31:[559,105,949,484,249,126,871], 32:[492,157,945,497,180,239,755],
    33:[514,179,904,505,525,130,864], 34:[493,203,932,546,605,118,924], 35:[497,203,953,473,233,153,811], 36:[479,95,964,502,217,313,695],
    37:[498,299,886,498,359,122,879], 38:[500,325,891,501,362,128,874], 39:[395,176,884,500,447,213,801], 40:[409,168,896,505,429,209,813],
    41:[418,128,838,509,354,229,776], 42:[522,157,938,497,261,105,897], 43:[535,88,964,499,170,266,746], 44:[523,242,899,501,307,130,864],
    'cr1':[500,30,970,500,535,232,768], 'cr2':[500,30,970,500,795,102,898], 'cr3':[500,30,970,500,445,278,722], 'cr4':[500,30,970,500,278,361,639],
    'cr5':[500,30,970,500,458,271,729], 'cr6':[500,30,970,500,451,274,725], 'cr7':[500,30,970,500,654,172,826], 'cr8':[500,30,970,500,884,58,941],
    'pd1':[500,30,970,500,255,372,628], 'pd10':[500,30,970,500,746,126,872], 'pd11':[500,30,970,500,768,116,884], 'pd12':[500,30,970,500,496,251,748],
    'pd2':[500,30,970,500,456,271,728], 'pd3':[500,30,970,500,328,336,664], 'pd4':[500,30,970,500,616,191,808], 'pd5':[500,30,970,500,442,279,721],
    'pd6':[500,30,970,500,410,295,705], 'pd7':[500,134,866,500,940,30,970], 'pd8':[500,30,970,500,581,209,790], 'pd9':[500,30,970,500,534,232,766],
    'sd1':[500,30,970,500,638,181,819], 'sd10':[500,30,970,500,638,181,819], 'sd11':[500,30,970,500,638,181,819], 'sd12':[500,30,970,500,636,181,818],
    'sd13':[500,30,970,500,638,181,819], 'sd14':[500,30,970,500,638,181,819], 'sd15':[500,30,970,500,638,181,819], 'sd16':[500,30,970,500,638,181,819],
    'sd2':[500,30,970,500,639,180,819], 'sd3':[500,30,970,500,638,181,819], 'sd4':[500,30,970,500,639,180,819], 'sd5':[500,30,970,500,638,181,819],
    'sd6':[500,30,970,500,638,181,819], 'sd7':[500,30,970,500,638,181,819], 'sd8':[500,30,970,500,638,181,819], 'sd9':[500,30,970,500,638,181,819],
    'vs1':[500,30,970,500,912,44,956], 'vs10':[500,30,970,500,848,76,924], 'vs11':[500,30,970,500,730,135,865], 'vs12':[500,30,970,500,804,98,901],
    'vs2':[500,30,970,500,795,102,898], 'vs3':[500,30,970,500,616,191,808], 'vs4':[500,30,970,500,858,71,929], 'vs5':[500,30,970,500,768,116,884],
    'vs6':[500,30,970,500,849,75,924], 'vs7':[500,30,970,500,802,99,901], 'vs8':[500,30,970,500,666,166,832], 'vs9':[500,30,970,500,724,138,861]
  };

  /* Small deterministic "noise" so the field looks the same on every visit */
  function frac(x) { return x - Math.floor(x); }

  /* Hover area: a rough silhouette (crown, shoulders, widest point, pot) as a clip-path */
  function hitPoly(g) {
    var tx = g[0] / 1000, top = g[1] / 1000, bot = g[2] / 1000, fx = g[3] / 1000, fw = g[4] / 1000, l = g[5] / 1000, r = g[6] / 1000;
    var h = bot - top, bw = r - l, cx = (l + r) / 2;
    var pts = [
      [tx, top], [cx + 0.30 * bw, top + 0.15 * h], [r, top + 0.40 * h], [r - 0.06 * bw, top + 0.62 * h],
      [fx + fw / 2, top + 0.70 * h], [fx + fw / 2, bot], [fx - fw / 2, bot], [fx - fw / 2, top + 0.70 * h],
      [l + 0.06 * bw, top + 0.62 * h], [l, top + 0.40 * h], [cx - 0.30 * bw, top + 0.15 * h]
    ];
    return 'polygon(' + pts.map(function (p) {
      return (Math.max(0, Math.min(1, p[0])) * 100).toFixed(1) + '% ' + (Math.max(0, Math.min(1, p[1])) * 100).toFixed(1) + '%';
    }).join(',') + ')';
  }

  function geomStyle(id, idx) {
    var g = GEOM[id] || [500, 60, 960, 500, 360, 150, 850];
    var j = frac(Math.sin(idx * 12.9898 + 4.1414) * 43758.5453);
    return '--tx:' + (g[0] / 1000) + ';--top:' + (g[1] / 1000) + ';--bot:' + (g[2] / 1000) +
           ';--fx:' + (g[3] / 1000) + ';--fw:' + (g[4] / 1000) + ';--j:' + j.toFixed(3) + ';--hit:' + hitPoly(g);
  }

  /* One unit: a big cut-out plant standing on white. Its details card is hidden
     until you hover (or tap / focus) the plant, then floats right above it. */
  function itemHTML(it, idx) {
    var isWished = !!wishlist[it.id];
    var isAdded = !!added[it.id];
    var spec = it.hasCare ? (
      '<div class="zz__spec">' +
        specRow('light', 'Light', it.light, it.lightText) +
        specRow('water', 'Water', it.water, it.waterText) +
      '</div>'
    ) : '';

    return '' +
    '<article class="zz" data-id="' + esc(it.id) + '" style="' + geomStyle(it.id, idx) + '">' +
      '<div class="zz__plant">' +
        '<button class="zz__toggle" type="button" aria-expanded="false" aria-label="' + esc(it.name) + ', show details"></button>' +
        '<div class="zz__sway"><img src="' + esc(it.img) + '" alt="' + esc(it.name) + '" width="500" height="500" loading="lazy" decoding="async"></div>' +
        '<div class="zz__pop" role="group" aria-label="' + esc(it.name) + '">' +
          '<span class="zz__pop-shadow" aria-hidden="true"></span>' +
          '<div class="zz__card">' +
            '<div class="zz__head">' +
              '<h3 class="zz__name">' + esc(it.name) + '</h3>' +
              '<button class="zz__wish' + (isWished ? ' is-wished' : '') + '" data-wish="' + esc(it.id) + '" aria-label="Save to wishlist" aria-pressed="' + isWished + '">' + HEART + '</button>' +
            '</div>' +
            '<p class="zz__desc">' + esc(it.desc) + '</p>' +
            spec +
            '<div class="zz__foot">' +
              '<span class="zz__cat">' + esc(it.catLabel) + '</span>' +
              '<span class="zz__price">' + fINR(it.price) + '</span>' +
            '</div>' +
            '<button class="zz__add' + (isAdded ? ' is-added' : '') + '" data-add="' + esc(it.id) + '">' + (isAdded ? 'Added to bag ✓' : 'Add to bag') + '</button>' +
          '</div>' +
          '<span class="zz__pop-rim" aria-hidden="true"></span>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  /* ---------------------------------------------------------------------
     VIEWS — how the plants are displayed. A small switcher above the plants picks one:
       Cards      the original grid of frosted-glass product cards (default)
       Honeycomb  a wall of hexagonal oak cells, one big plant standing in each
       Scatter    the staggered zig-zag of loose plants
     Honeycomb uses 3 columns on desktop (2 for a very short list), 2 on tablets, 1 on phones, so the cells
     and plants stay large and roomy. The hover card works the same in both views.
     --------------------------------------------------------------------- */
  var VIEW_KEY = 'aranya.view3';
  var viewMode = 'cards';
  /* Cards only: the Honeycomb and Scatter layouts below are switched off (no switcher, saved choices ignored). */
  function applyViewClass() {
    document.body.classList.toggle('view-cards', viewMode === 'cards');
    if (gridEl) gridEl.className = viewMode === 'cards' ? 'grid' : 'zigzag';
  }

  var fieldUnits = [];
  function f1(v) { return v.toFixed(1); }

  /* put a plant so the middle of its base sits on (cx, baseY); size it by its visible width */
  function standOn(u, cx, baseY, P, maxH) {
    var g = GEOM[u.getAttribute('data-id')];
    var bw = g ? (g[6] - g[5]) / 1000 : 0.7, fx = g ? g[3] / 1000 : 0.5, bot = g ? g[2] / 1000 : 0.95;
    var Ps = P * Math.max(0.74, Math.min(1.1, 0.70 / Math.max(bw, 0.3)));
    if (maxH && g) { var vis = (g[2] - g[1]) / 1000 * Ps; if (vis > maxH) Ps *= maxH / vis; }     // never taller than its cell
    Ps = Math.round(Ps);
    var left = cx - fx * Ps, top = baseY - bot * Ps;
    u.style.left = left.toFixed(1) + 'px'; u.style.top = top.toFixed(1) + 'px';
    u.style.width = u.style.height = Ps + 'px';
    u.style.transform = '';
    u._y = top; u._p = Ps; u._d = 1;
  }

  /* ---------- drawing the oak honeycomb (SVG behind the plants) ---------- */
  var SVG_DEFS =
    '<defs>' +
      '<pattern id="oak" patternUnits="userSpaceOnUse" width="512" height="512" patternTransform="scale(.8)"><image href="assets/oak.webp" width="512" height="512"/></pattern>' +
      '<linearGradient id="backGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e4ddd0"/><stop offset=".3" stop-color="#f4f0e8"/><stop offset="1" stop-color="#fdfcf9"/></linearGradient>' +
      '<linearGradient id="frontShade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".24"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#3a1d04" stop-opacity=".28"/></linearGradient>' +
      '<filter id="hexShadow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="13"/></filter>' +
    '</defs>';
  var S3 = Math.sqrt(3) / 2;
  function hexPts(cx, cy, R) {                           // flat-top hexagon: points left and right
    var a = [];
    for (var k = 0; k < 6; k++) { var th = k * Math.PI / 3; a.push([cx + R * Math.cos(th), cy + R * Math.sin(th)]); }
    return a;
  }
  function poly(pts) { return 'M' + pts.map(function (p) { return f1(p[0]) + ',' + f1(p[1]); }).join('L') + 'Z'; }

  /* one cell: pale back panel, four-sided depth (walls lit from above), then the oak front frame */
  function geom(R) {
    var a = S3 * R, fw = a * 0.11, a1 = a - fw, R1 = a1 / S3, R2 = R1 * 0.9;
    return { a: a, fw: fw, a1: a1, R1: R1, R2: R2, lift: R1 * 0.05 };
  }
  function honeyCell(cx, cy, R) {
    var g = geom(R);
    var outer = hexPts(cx, cy, R), inner = hexPts(cx, cy, g.R1), back = hexPts(cx, cy - g.lift, g.R2);
    var s = '<path d="' + poly(back) + '" fill="url(#backGrad)"/>';
    for (var k = 0; k < 6; k++) {
      var d = poly([inner[k], inner[(k + 1) % 6], back[(k + 1) % 6], back[k]]);
      var v = Math.sin((k + 0.5) * Math.PI / 3);        // +1 = the floor (faces up, catches light), -1 = the ceiling (faces down, dark)
      s += '<path d="' + d + '" fill="url(#oak)"/>';
      s += v > 0 ? '<path d="' + d + '" fill="#fff" fill-opacity="' + (0.04 + 0.2 * v).toFixed(2) + '"/>'
                 : '<path d="' + d + '" fill="#2a1403" fill-opacity="' + (0.1 + 0.46 * -v).toFixed(2) + '"/>';
      s += '<path d="' + d + '" fill="none" stroke="#5a3208" stroke-opacity=".28" stroke-width="1"/>';
    }
    var ring = poly(outer) + poly(inner);
    s += '<path fill-rule="evenodd" d="' + ring + '" fill="url(#oak)"/><path fill-rule="evenodd" d="' + ring + '" fill="url(#frontShade)"/>';
    s += '<path d="' + poly(inner) + '" fill="none" stroke="#fff4d8" stroke-opacity=".8" stroke-width="1.4"/>';      // lacquered inner edge
    s += '<path d="' + poly(outer) + '" fill="none" stroke="#6a3d0e" stroke-opacity=".5" stroke-width="1"/>';
    return s;
  }
  function mountSVG(W, H, body) {
    clearShelf();
    gridEl.insertAdjacentHTML('afterbegin', '<svg class="shelf-svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' + SVG_DEFS + body + '</svg>');
    var svg = gridEl.firstChild;
    requestAnimationFrame(function () { requestAnimationFrame(function () { svg.classList.add('is-in'); }); });
  }
  function clearShelf() {
    var old = gridEl.querySelector('.shelf-svg');
    if (old) old.parentNode.removeChild(old);
  }

  /* ---------- Honeycomb ---------- */
  function layoutHoney(units, W) {
    var n = units.length;
    var cols = Math.min(n, W >= 900 ? (n <= 6 ? 2 : 3) : (W >= 520 ? 2 : 1));
    var R = Math.min(W / (1.5 * cols + 0.5), 300);          // cell radius: big cells, big plants
    var x0 = (W - R * (1.5 * cols + 0.5)) / 2, h = 2 * S3 * R, g = geom(R);
    var P = Math.min(g.a1 * 2 * 1.02, 440);                 // plant size from the cell's opening (big)
    var baseDy = (g.a1 + (g.a2 = S3 * g.R2) - g.lift) / 2;  // the middle of the floor (between the front edge and the back)
    var shadow = '', cells = '', rows = Math.ceil(n / cols), bottom = 0;
    for (var i = 0; i < n; i++) {
      var col = i % cols, row = Math.floor(i / cols);
      var cx = x0 + R + col * 1.5 * R, cy = h / 2 + row * h + (col % 2 ? h / 2 : 0);
      shadow += '<path d="' + poly(hexPts(cx, cy, R)) + '"/>';
      cells += honeyCell(cx, cy, R);
      standOn(units[i], cx, cy + baseDy, P, baseDy + g.a1 - 18);
      bottom = Math.max(bottom, cy + h / 2);
    }
    var H = Math.ceil(bottom + 30);
    mountSVG(W, H, '<g fill="#3a2a14" opacity=".3" transform="translate(9,15)" filter="url(#hexShadow)">' + shadow + '</g>' + cells);
    gridEl.style.height = H + 'px';
  }

  /* ---------- Scatter: the staggered zig-zag of loose plants ---------- */
  function layoutScatter(units, W) {
    var n = units.length;
    clearShelf();
    var m = W >= 900 ? 4 : (W >= 600 ? 3 : 2);              // columns
    var cell = W / m;
    var P = Math.round(Math.min(cell * (m === 2 ? 1.1 : 1), 360));   // plant box
    var rowH = P * 1.18;                                      // distance between plants in a column
    var bottom = 0;
    for (var i = 0; i < n; i++) {
      var u = units[i], c = i % m, r = Math.floor(i / m);
      var jx = (frac(Math.sin(i * 91.7 + 3.3) * 4375.85) - 0.5) * P * 0.06;
      var jy = (frac(Math.sin(i * 47.3 + 8.1) * 9821.17) - 0.5) * P * 0.06;
      var x = c * cell + (cell - P) / 2 + jx;
      var top = Math.max(0, r * rowH + (c % 2 ? rowH / 2 : 0) + jy);
      var g = GEOM[u.getAttribute('data-id')], bw = g ? (g[6] - g[5]) / 1000 : 0.7;
      var Ps = Math.round(P * Math.max(0.74, Math.min(1.1, 0.70 / Math.max(bw, 0.3))));
      u.style.left = (x + (P - Ps) / 2).toFixed(1) + 'px';
      u.style.top = (top + (P - Ps) / 2).toFixed(1) + 'px';
      u.style.width = u.style.height = Ps + 'px';
      u._y = top + (P - Ps) / 2; u._p = Ps;
      u._d = 0.5 + frac(Math.sin(i * 78.233 + 1.7) * 12345.678);   // depth: how much it drifts against the scroll
      bottom = Math.max(bottom, top + P);
    }
    gridEl.style.height = Math.ceil(bottom + 40) + 'px';
  }

  function layoutField() {
    if (!gridEl) return;
    var units = fieldUnits = Array.prototype.slice.call(gridEl.querySelectorAll('.zz'));
    if (viewMode === 'cards') { clearShelf(); gridEl.style.height = ''; return; }
    if (!units.length) { clearShelf(); gridEl.style.height = ''; return; }
    var W = gridEl.clientWidth || 320;
    if (viewMode === 'honey') layoutHoney(units, W);
    else layoutScatter(units, W);
  }

  /* the switcher: Cards · Honeycomb · Scatter */
  function buildViews() {
    if (!gridEl || document.querySelector('.views')) return;
    var el = document.createElement('div');
    el.className = 'views'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Choose a view');
    [['cards', 'Cards'], ['honey', 'Honeycomb'], ['scatter', 'Scatter']].forEach(function (v) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'views__btn' + (v[0] === viewMode ? ' is-active' : ''); b.setAttribute('data-view', v[0]);
      b.setAttribute('aria-pressed', v[0] === viewMode ? 'true' : 'false'); b.textContent = v[1];
      el.appendChild(b);
    });
    el.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-view]') : null;
      if (!b) return;
      viewMode = b.getAttribute('data-view');
      try { localStorage.setItem(VIEW_KEY, viewMode); } catch (x) {}
      var all = el.querySelectorAll('.views__btn');
      for (var i = 0; i < all.length; i++) { var on = all[i] === b; all[i].classList.toggle('is-active', on); all[i].setAttribute('aria-pressed', on ? 'true' : 'false'); }
      closeOpen();
      renderGrid();
    });
    gridEl.parentNode.insertBefore(el, gridEl);
  }

  function meter(l) {
    var s = '';
    for (var i = 0; i < l; i++) s += '●';
    for (var j = 0; j < 3 - l; j++) s += '○';
    return s;
  }

  var WATER_LINE = ['', 'Water sparingly', 'Water weekly', 'Keep moist'];
  var ADD_LABEL = '[+] Add<span class="card__more"> to bag</span>', ADDED_LABEL = '[\u2713] Added';

  function fitStyle(it) {
    var g = GEOM[it.id] || [500, 60, 960, 500, 360, 150, 850];
    // plants fill their ticket; everything else is a little smaller and centred
    var s = Math.min((it.hasCare ? 0.92 : 0.86) / ((g[6] - g[5]) / 1000), (it.hasCare ? 0.94 : 0.9) / ((g[2] - g[1]) / 1000));
    var foot = it.hasCare ? 0.97 : 0.95;                         // where the base of the cut-out stands
    if (it.id === 'pd7') foot = 0.5 + (g[2] - g[1]) / 2000 * s;   // a wall shelf has no floor: centre it
    var fit = 'width:' + (s * 100).toFixed(1) + '%;left:' + ((0.5 - (g[5] + g[6]) / 2000 * s) * 100).toFixed(1) +
              '%;top:' + ((foot - g[2] / 1000 * s) * 100).toFixed(1) + '%';
    return fit;
  }

  function cardHTML(it) {
    var isWished = !!wishlist[it.id];
    var isAdded = !!added[it.id];
    /* scale each cut-out by what is visible in it, so every plant fills its ticket and stands on the same line */
    var fit = fitStyle(it);

    return '' +
    '<article class="card' + (it.hasCare ? '' : ' card--goods') + '" data-id="' + esc(it.id) + '">' +
      '<a class="card__media" href="' + itemURL(it.id) + '"><div class="card__plant"><img style="' + fit + '" src="' + esc(it.img) + '" alt="' + esc(it.name) + '" width="500" height="500" loading="lazy" decoding="async"></div></a>' +
      '<div class="card__cut" aria-hidden="true"></div>' +
      '<div class="card__body">' +
        '<h3 class="card__name"><a href="' + itemURL(it.id) + '">' + esc(it.name) + '</a></h3>' +
        '<div class="card__row"><span class="card__cat">' + esc(it.catLabel) + '</span><span class="card__price">' + fINR(it.price) + '</span></div>' +
        '<div class="card__rule" aria-hidden="true"></div>' +
        '<p class="card__desc">' + esc(it.desc) + '</p>' +
        (it.hasCare ? '<p class="card__care">' + esc(it.lightText) + ' / ' + esc(WATER_LINE[it.water]) + '</p>' : '') +
        '<div class="card__foot">' +
          '<button class="card__add' + (isAdded ? ' is-added' : '') + '" data-add="' + esc(it.id) + '">' + (isAdded ? ADDED_LABEL : ADD_LABEL) + '</button>' +
          '<button class="card__wish' + (isWished ? ' is-wished' : '') + '" data-wish="' + esc(it.id) + '" aria-label="Save to wishlist" aria-pressed="' + isWished + '"></button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  /* One entrance for everything below the first screen: a short rise and fade, neighbours one after another. */
  var enterIO = null;
  function enter(els) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !window.IntersectionObserver) return;
    if (!enterIO) enterIO = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, wait = Math.min(n++, 7) * 70;
        enterIO.unobserve(el);
        el.style.setProperty('--d', wait + 'ms');
        el.classList.add('is-in');
        setTimeout(function () { el.classList.remove('enter', 'is-in'); el.style.removeProperty('--d'); }, wait + 1500);  // then it is an ordinary element again
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    Array.prototype.forEach.call(els, function (el) { el.classList.add('enter'); enterIO.observe(el); });
  }

  /* a picture fades in when it has arrived instead of popping */
  function fadePictures(root) {
    Array.prototype.forEach.call(root.querySelectorAll('.card__plant img'), function (img) {
      if (img.complete && img.naturalWidth) return;
      img.classList.add('is-loading');
      function done() { img.classList.remove('is-loading'); }
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
    });
  }

  function renderGrid(quiet) {                       // quiet: redrawn while typing, so no entrance
    if (!gridEl) return;
    var list = currentList();
    if (countEl) {
      var unit = page === 'home' ? 'species in view' : 'items';
      countEl.textContent = list.length + ' ' + unit;
    }
    applyViewClass();
    if (!list.length) {
      gridEl.innerHTML = '<div class="grid__empty">No matches in the archive. Try another search.</div>';
      gridEl.style.height = '';
      fieldUnits = [];
      return;
    }
    if (viewMode === 'cards') {                       // the original product cards
      clearShelf(); fieldUnits = []; gridEl.style.height = '';
      gridEl.innerHTML = list.map(cardHTML).join('');
      fadePictures(gridEl);
      if (!quiet) enter(gridEl.children);
      return;
    }
    gridEl.style.animation = '';
    gridEl.innerHTML = list.map(itemHTML).join('');
    layoutField();
    observeReveal();
    queueDepth();
  }

  /* Entrance: the first time a plant scrolls into view it rises out of the page.
     Without IntersectionObserver, show everything at once. */
  var revealIO = null;
  function observeReveal() {
    var i, units = gridEl.querySelectorAll('.zz');
    if (revealIO) { revealIO.disconnect(); revealIO = null; }
    if (!('IntersectionObserver' in window)) {
      for (i = 0; i < units.length; i++) units[i].classList.add('is-in');
      return;
    }
    revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        revealIO.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.12 });
    for (i = 0; i < units.length; i++) revealIO.observe(units[i]);
  }

  /* 3D depth: while scrolling, each plant drifts a little against the page at its
     own rate, so the field has parallax depth. Skipped for reduced motion. */
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var depthTick = false;
  function updateDepth() {
    depthTick = false;
    if (reduceMotion || !gridEl || !fieldUnits.length || viewMode !== 'scatter') return;
    var vh = window.innerHeight, gTop = gridEl.getBoundingClientRect().top;
    for (var i = 0; i < fieldUnits.length; i++) {
      var u = fieldUnits[i], p = u._p || 300, y = gTop + (u._y || 0);
      if (y > vh + 400 || y + p < -400) continue;
      var c = y + p / 2 - vh / 2;                                   // distance from the middle of the screen
      var off = Math.max(-16, Math.min(16, c * ((u._d || 1) - 1) * 0.05));
      u.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0)';
    }
    var live = gridEl.querySelector('.zz:hover, .zz.is-open');      // keep its card on screen while scrolling
    if (live) placePop(live);
  }
  function queueDepth() { if (!depthTick) { depthTick = true; requestAnimationFrame(updateDepth); } }

  /* Hover card placement: keep it on screen (the pointer keeps aiming at the
     crown), and flip it under the plant if there is no room above. */
  function placePop(unit) {
    var pop = unit.querySelector('.zz__pop'), plant = unit.querySelector('.zz__plant');
    if (!pop || !plant) return;
    var cs = getComputedStyle(unit);
    var tx = parseFloat(cs.getPropertyValue('--tx')) || 0.5;
    var top = parseFloat(cs.getPropertyValue('--top')) || 0.05;
    var bot = parseFloat(cs.getPropertyValue('--bot')) || 0.95;
    var r = plant.getBoundingClientRect();
    var cardW = pop.offsetWidth, cardH = pop.offsetHeight, margin = 10;
    var left = r.left + tx * r.width - cardW / 2;
    var clamped = Math.max(margin, Math.min(left, window.innerWidth - cardW - margin));
    pop.style.setProperty('--shift', (clamped - left).toFixed(1) + 'px');
    // Vertical: right above the crown if it fits under the nav; otherwise under the plant;
    // otherwise slide it over the plant just enough that the whole card is on screen.
    var navB = 92, margin2 = 10, vh = window.innerHeight;
    var crownY = r.top + top * r.height, baseY = r.top + bot * r.height;
    var topAbove = crownY - cardH - 2;                       // card top if it sits above the crown
    var topBelow = baseY - 2;                                // card top if it sits under the plant
    var below = false, dy = 0;
    if (topAbove >= navB) { below = false; dy = 0; }
    else if (topBelow + cardH <= vh - margin2) { below = true; dy = 0; }
    else {
      var want = Math.max(navB, Math.min(topAbove, vh - margin2 - cardH));
      dy = want - topAbove;
    }
    pop.classList.toggle('is-below', below);
    pop.style.setProperty('--dy', dy.toFixed(1) + 'px');
  }

  function hoverCapable() { return !!(window.matchMedia && window.matchMedia('(hover: hover)').matches); }
  function closeOpen(except) {
    if (!gridEl) return;
    var open = gridEl.querySelectorAll('.zz.is-open');
    for (var i = 0; i < open.length; i++) {
      if (open[i] === except) continue;
      open[i].classList.remove('is-open');
      var b = open[i].querySelector('.zz__toggle');
      if (b) b.setAttribute('aria-expanded', 'false');
    }
  }
  function toggleOpen(unit) {
    var willOpen = !unit.classList.contains('is-open');
    closeOpen(unit);
    unit.classList.toggle('is-open', willOpen);
    var b = unit.querySelector('.zz__toggle');
    if (b) b.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    if (willOpen) placePop(unit);
  }

  /* Pointer behaviour on the field: aim the card, tilt the plant in 3D toward the pointer */
  function initField() {
    if (!gridEl) return;
    var hoverUnit = null;
    gridEl.addEventListener('mouseover', function (e) {
      var unit = e.target.closest ? e.target.closest('.zz') : null;
      if (!unit || unit === hoverUnit) return;
      hoverUnit = unit;
      placePop(unit);
    });
    gridEl.addEventListener('mouseleave', function () { hoverUnit = null; });
    gridEl.addEventListener('focusin', function (e) {
      var unit = e.target.closest ? e.target.closest('.zz') : null;
      if (unit) placePop(unit);
    });
    gridEl.addEventListener('mousemove', function (e) {
      if (reduceMotion) return;
      var t = e.target;
      if (!t || !t.classList || !t.classList.contains('zz__toggle')) return;
      var img = t.parentNode.querySelector('.zz__sway img');
      if (!img) return;
      var r = t.getBoundingClientRect();
      var dx = (e.clientX - r.left) / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.5;
      img.style.transform = 'perspective(800px) rotateY(' + (dx * 18).toFixed(2) + 'deg) rotateX(' + (-dy * 12).toFixed(2) + 'deg) translateY(-8px) scale(1.04)';
    });
    gridEl.addEventListener('mouseout', function (e) {
      var t = e.target;
      if (!t || !t.classList || !t.classList.contains('zz__toggle')) return;
      if (e.relatedTarget && t.contains(e.relatedTarget)) return;
      var img = t.parentNode.querySelector('.zz__sway img');
      if (img) img.style.transform = '';
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeOpen(); });
    window.addEventListener('scroll', queueDepth, { passive: true });
    var layoutTimer;
    window.addEventListener('resize', function () {
      clearTimeout(layoutTimer);
      layoutTimer = setTimeout(function () { layoutField(); queueDepth(); }, 100);
    });
  }

  /* Update a single unit's heart / Add button in place (no full re-render, so the
     page doesn't flash or jump when you tap them). */
  function syncItem(id) {
    var sid = String(id), i, els, on;
    els = document.querySelectorAll('[data-wish]');
    on = !!wishlist[sid];
    for (i = 0; i < els.length; i++) {
      if (els[i].getAttribute('data-wish') !== sid) continue;
      els[i].classList.toggle('is-wished', on);
      els[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    els = document.querySelectorAll('[data-add]');
    on = !!added[sid];
    for (i = 0; i < els.length; i++) {
      if (els[i].getAttribute('data-add') !== sid) continue;
      els[i].classList.toggle('is-added', on);
      if (els[i].classList.contains('card__add')) els[i].innerHTML = on ? ADDED_LABEL : ADD_LABEL;
      else els[i].textContent = on ? 'Added to bag ✓' : 'Add to bag';
    }
  }

  function renderChips() {
    if (!chipsEl) return;
    chipsEl.innerHTML = CATS.map(function (c) {
      var active = c[0] === activeCategory;
      return '<button class="chip' + (active ? ' is-active' : '') + '" data-cat="' + c[0] + '">' + esc(c[1]) + '</button>';
    }).join('');
  }

  /* ---------------------------------------------------------------------
     WISHLIST + CART ACTIONS
     --------------------------------------------------------------------- */
  function toggleWishlist(id) {
    if (wishlist[id]) delete wishlist[id]; else wishlist[id] = true;
    saveJSON(LS_WISH, wishlist);
  }

  function addToCart(id, qty) {
    qty = qty || 1;
    var p = findProduct(id);
    if (!p) return;
    var cur = bag[id];
    bag[id] = { id: p.id, name: p.name, price: p.price, qty: (cur ? cur.qty : 0) + qty };
    saveJSON(LS_BAG, bag);
    bagOpen = true;
    added[id] = true;
    if (addedTimers[id]) clearTimeout(addedTimers[id]);
    addedTimers[id] = setTimeout(function () { delete added[id]; syncItem(id); }, 1600);
    syncItem(id);
    renderBag();
  }
  function incItem(id) { if (bag[id]) { bag[id].qty += 1; saveJSON(LS_BAG, bag); renderBag(); } }
  function decItem(id) {
    var c = bag[id]; if (!c) return;
    if (c.qty <= 1) { delete bag[id]; if (!Object.keys(bag).length) bagOpen = false; }
    else c.qty -= 1;
    saveJSON(LS_BAG, bag); renderBag();
  }
  function removeItem(id) {
    delete bag[id]; if (!Object.keys(bag).length) bagOpen = false;
    saveJSON(LS_BAG, bag); renderBag();
  }
  function clearBag() { bag = {}; bagOpen = false; saveJSON(LS_BAG, bag); renderBag(); }
  function toggleBag() { bagOpen = !bagOpen; renderBag(); }

  function confirmOrder() {
    var items = Object.keys(bag).map(function (k) { return bag[k]; });
    if (!items.length) return;
    var total = 0;
    var lines = items.map(function (it, i) {
      var line = it.price * it.qty; total += line;
      return (i + 1) + '. ' + it.name + ' x' + it.qty + ' (' + fINR(line) + ')';
    });
    var msg = 'Hello Aranya Archive, I would like to order:\n\n' + lines.join('\n') +
      '\n\nTotal: ' + fINR(total) + '\n\nPlease confirm availability and delivery.';
    var url = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(msg);
    emit('aranya:order', { total: total, items: items.map(function (it) { return { id: String(it.id), name: it.name, price: it.price, qty: it.qty }; }) });
    var w = window.open(url, '_blank', 'noopener');
    if (!w) window.location.href = url;
  }

  /* ---------------------------------------------------------------------
     BAG RENDERING
     --------------------------------------------------------------------- */
  var bagWrap;
  var bagState = '';
  function renderBag() {
    if (!bagWrap) return;
    var arr = Object.keys(bag).map(function (k) { return bag[k]; });
    arr.forEach(function (i) { var p = findProduct(i.id); if (p) i.price = p.price; });   // a saved bag follows today's prices
    if (!arr.length) { bagWrap.className = 'bag-wrap hidden'; bagWrap.innerHTML = ''; bagState = ''; return; }
    var state = bagOpen ? 'open' : 'closed';
    bagWrap.className = 'bag-wrap' + (state === bagState ? ' is-still' : '');
    bagState = state;
    var count = arr.reduce(function (n, i) { return n + i.qty; }, 0);
    var total = arr.reduce(function (n, i) { return n + i.price * i.qty; }, 0);

    if (!bagOpen) {
      bagWrap.innerHTML =
        '<div class="bag"><button class="bag__collapsed" data-bag-toggle>' +
          '<span class="icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h12l-1 12H7z"></path><path d="M9 8V7a3 3 0 0 1 6 0v1"></path></svg></span>' +
          '<span class="label">' + count + ' in your bag</span>' +
          '<span class="total">' + fINR(total) + '</span>' +
          '<span class="view">View<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 15l-6-6-6 6"></path></svg></span>' +
        '</button></div>';
      return;
    }

    var itemsHTML = arr.map(function (it) {
      var p = findProduct(it.id);
      return '<div class="bag__item">' +
        (p ? '<a class="bag__thumb" href="' + itemURL(it.id) + '" tabindex="-1" aria-hidden="true"><img style="' + p.fit + '" src="' + esc(p.img) + '" alt=""></a>' : '') +
        '<div class="bag__item-info">' +
          '<div class="bag__item-name">' + esc(it.name) + '</div>' +
          '<div class="bag__item-each">' + fINR(it.price) + ' each</div>' +
        '</div>' +
        '<div class="bag__qty">' +
          '<button class="dec" data-dec="' + esc(it.id) + '" aria-label="Decrease">−</button>' +
          '<span class="n">' + it.qty + '</span>' +
          '<button class="inc" data-inc="' + esc(it.id) + '" aria-label="Increase">+</button>' +
        '</div>' +
        '<span class="bag__line">' + fINR(it.price * it.qty) + '</span>' +
        '<button class="bag__remove" data-remove="' + esc(it.id) + '" aria-label="Remove">×</button>' +
      '</div>';
    }).join('');

    bagWrap.innerHTML =
      '<div class="bag"><div>' +
        '<div class="bag__head">' +
          '<span class="bag__head-title">Your bag <span>(' + count + ')</span></span>' +
          '<button class="bag__min" data-bag-toggle>Close ×</button>' +
        '</div>' +
        '<div class="bag__items">' + itemsHTML + '</div>' +
        '<div class="bag__foot">' +
          '<div class="bag__total-row"><span class="k">Total</span><span class="v">' + fINR(total) + '</span></div>' +
          '<div class="bag__actions">' +
            '<button class="bag__btn clear" data-clear>Clear</button>' +
            '<button class="bag__btn confirm" data-confirm>' +
              '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.7 15L2 21.8l4.9-1.3A10 10 0 1 0 12 2Zm0 18a8 8 0 0 1-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8 8 0 1 1 12 20Zm4.4-5.5c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1-.2.2-.6.8-.8.9-.1.2-.3.2-.5.1-.7-.3-1.4-.7-2-1.4-.5-.5-.8-1.1-1.1-1.7-.1-.2 0-.4.1-.5l.4-.4c.1-.1.1-.3.2-.4 0-.1 0-.3-.1-.4l-.7-1.7c-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.7.7-.9 1.6-.7 2.6.3 1.2 1 2.2 1.2 2.4 0 .1 1.6 2.5 3.9 3.5.5.2 1 .4 1.4.5.5.1.9.1 1.3.1.4-.1 1.4-.6 1.6-1.1.2-.5.2-1 .1-1.1-.1-.1-.2-.2-.4-.3Z"></path></svg>' +
              'Confirm Order on WhatsApp</button>' +
          '</div>' +
        '</div>' +
      '</div></div>';
  }

  /* ---------------------------------------------------------------------
     NAV: scroll shrink + mobile menu
     --------------------------------------------------------------------- */
  function initNav() {
    var nav = document.querySelector('.nav');
    var burger = document.querySelector('.nav__burger');
    var menu = document.querySelector('.mobile-menu');
    if (burger && menu) {
      burger.addEventListener('click', function () { menu.classList.toggle('open'); });
      var mlinks = menu.querySelectorAll('a');
      for (var i = 0; i < mlinks.length; i++) mlinks[i].addEventListener('click', function () { menu.classList.remove('open'); });
      var head = document.querySelector('.site-header');
      head.addEventListener('click', function (e) { if (e.target === head) menu.classList.remove('open'); });
    }
    if (!nav) return;
    var ticking = false;
    function onScroll() {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        var y = window.scrollY || window.pageYOffset || 0;
        nav.classList.toggle('shrunk', y > 30);
        var hero = document.querySelector('.hero');
        var header = document.querySelector('.site-header');
        var cat = document.getElementById('catalog');
        var foot = document.querySelector('.footer');
        var atFoot = !!foot && foot.getBoundingClientRect().top <= 80;        // the last screen stands on its own, like the first
        var atTop = !!hero && (cat ? cat.getBoundingClientRect().top > 80 : y < hero.offsetHeight - 80);
        var sheet = document.querySelector('.pdp__sheet');       // on phones the product sheet fills the first screen
        if (sheet && window.matchMedia('(max-width: 559px)').matches) atTop = sheet.getBoundingClientRect().bottom > 80;
        if (header) header.classList.toggle('is-hidden', atTop || atFoot);
        ticking = false;
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* Filler paragraph behind the hero. x / w are shares of the hero's width, y / h of its height.
     Open the page with ?text to drag and resize it; the bar shows the numbers to copy into NOTE_PLACE. */
  var NOTE_PLACE = {
    desktop: { x: 0.363, w: 0.484 },                 // locked; top and bottom follow the name and tagline (autoFit)
    mobile:  { x: 0.06, y: 0.22, w: 0.88, h: 0.22 }
  };
  function initHeroNote() {
    var hero = document.querySelector('.hero'), note = document.getElementById('heroNote');
    if (!hero || !note) return;
    var key = window.matchMedia('(max-width: 820px)').matches ? 'mobile' : 'desktop';
    var editing = /[?&]text(=|&|$)/.test(location.search), STORE = 'aranya.note.' + key;
    var stacked = window.matchMedia('(max-width: 820px) and (orientation: portrait)');
    var story = note.textContent;
    function words() { note.textContent = key === 'mobile' && !stacked.matches ? note.getAttribute('data-short') : story; }
    words();
    var cfg = {};
    Object.keys(NOTE_PLACE[key]).forEach(function (k) { cfg[k] = NOTE_PLACE[key][k]; });
    if (editing) {
      try { var saved = JSON.parse(localStorage.getItem(STORE)); if (saved) ['x', 'y', 'w', 'h'].forEach(function (k) { if (typeof saved[k] === 'number') cfg[k] = saved[k]; }); } catch (e) {}
    }
    var frame = null, read = null;
    function pct(v) { return (v * 100).toFixed(1); }
    /* The space above the paragraph equals the space under the tagline, and the space between the paragraph
       and the name equals the space between the name and the tagline. Offsets ignore scroll transforms. */
    function autoFit() {
      var content = hero.querySelector('.hero__content'), title = hero.querySelector('.hero__title'), tag = hero.querySelector('.hero__tagline');
      var unit = title.offsetWidth / 1000, titleTop = content.offsetTop + title.offsetTop;
      var baseline = titleTop + 114 * unit, capTop = baseline - 95 * unit;   // the name, in its 1000-unit drawing
      var gap = content.offsetTop + tag.offsetTop + 7 - (baseline + 29 * unit);   // from the tail of the "y" to the tagline's letters
      var top = hero.clientHeight - content.offsetTop - tag.offsetTop - tag.offsetHeight;
      return { top: top, bottom: capTop - gap + 9 - 7 * unit };                // +9: empty strip under the last baseline; 7 units: extra breathing room above the name
    }
    var shown = { y: 0, h: 0 };
    /* The story is never cut off: the type keeps its usual size when the story fits the space, shrinks when it
       would overflow and grows when it would leave a hole. Returns the line height that fills the space. */
    function fitStory(height) {
      note.style.fontSize = ''; note.style.height = 'auto';
      var size = parseFloat(getComputedStyle(note).fontSize), line, lines;
      function measure() {
        line = size * 1.625; note.style.fontSize = size + 'px'; note.style.lineHeight = line + 'px';
        lines = Math.max(1, Math.round(note.offsetHeight / line));
        return lines * line;
      }
      var used = measure();
      while (used > height + 2 && size > 7) { size -= 0.25; used = measure(); }
      while (used < height * 0.9 && size < 22) {
        size += 0.25; used = measure();
        if (used > height + 2) { size -= 0.25; measure(); break; }
      }
      return height / lines;
    }
    function layout() {
      var W = hero.clientWidth, H = hero.clientHeight, top, height, left = cfg.x * W, width = cfg.w * W;
      words();
      if (stacked.matches && !editing) {
        var links = hero.querySelector('.hero__menu'), box_ = hero.querySelector('.hero__content');
        var name = hero.querySelector('.hero__title'), pad = parseFloat(getComputedStyle(hero).paddingLeft);
        left = pad; width = W - 2 * pad;
        top = links.offsetTop + links.offsetHeight + 14;
        height = Math.max(26, box_.offsetTop + name.offsetTop - 10 - top);
      } else if (cfg.y === undefined) {
        var fit = autoFit();
        top = fit.top; height = Math.max(26, fit.bottom - fit.top);
      } else {
        top = cfg.y * H; height = Math.max(26, cfg.h * H);
        var menu = hero.querySelector('.hero__menu');
        if (key === 'mobile' && !editing && menu) top = Math.max(top, menu.offsetTop + menu.offsetHeight + 14);
      }
      note.style.width = width.toFixed(2) + 'px';
      var line = fitStory(height);
      shown.y = top / H; shown.h = height / H;
      note.style.lineHeight = line + 'px';
      var box = { left: left, top: top, width: width, height: height };
      [note, frame].forEach(function (el) { if (el) Object.keys(box).forEach(function (k) { el.style[k] = box[k].toFixed(2) + 'px'; }); });
      if (read) read.textContent = key + '  x ' + pct(cfg.x) + '  y ' + pct(shown.y) + '  w ' + pct(cfg.w) + '  h ' + pct(shown.h) + '  screen ' + W + '×' + H;
    }
    if (editing) {
      frame = document.createElement('div'); frame.className = 'note-frame';
      [[0, 0, -1, -1], [50, 0, 0, -1], [100, 0, 1, -1], [100, 50, 1, 0], [100, 100, 1, 1], [50, 100, 0, 1], [0, 100, -1, 1], [0, 50, -1, 0]].forEach(function (d) {
        var h = document.createElement('i');
        h.style.left = d[0] + '%'; h.style.top = d[1] + '%'; h.setAttribute('data-x', d[2]); h.setAttribute('data-y', d[3]);
        h.style.cursor = (d[2] && d[3]) ? (d[2] === d[3] ? 'nwse-resize' : 'nesw-resize') : (d[2] ? 'ew-resize' : 'ns-resize');
        frame.appendChild(h);
      });
      hero.appendChild(frame);
      var panel = document.createElement('div'); panel.className = 'note-panel';
      panel.innerHTML = '<span></span><button type="button">Reset</button>';
      read = panel.firstChild; document.body.appendChild(panel);
      panel.lastChild.addEventListener('click', function () { try { localStorage.removeItem(STORE); } catch (e) {} location.reload(); });
      window.addEventListener('scroll', function () { panel.style.display = window.scrollY > 40 ? 'none' : ''; }, { passive: true });
      var drag = null;
      frame.addEventListener('pointerdown', function (e) {
        e.preventDefault(); frame.setPointerCapture(e.pointerId);
        var t = e.target;
        cfg.y = shown.y; cfg.h = shown.h;
        drag = { px: e.clientX, py: e.clientY, x: cfg.x, y: cfg.y, w: cfg.w, h: cfg.h,
                 ex: +(t.getAttribute('data-x') || 0), ey: +(t.getAttribute('data-y') || 0), move: t === frame };
      });
      frame.addEventListener('pointermove', function (e) {
        if (!drag) return;
        var dx = (e.clientX - drag.px) / hero.clientWidth, dy = (e.clientY - drag.py) / hero.clientHeight;
        if (drag.move) { cfg.x = drag.x + dx; cfg.y = drag.y + dy; }
        if (drag.ex === 1) cfg.w = Math.max(0.08, drag.w + dx);
        if (drag.ex === -1) { cfg.w = Math.max(0.08, drag.w - dx); cfg.x = drag.x + drag.w - cfg.w; }
        if (drag.ey === 1) cfg.h = Math.max(0.05, drag.h + dy);
        if (drag.ey === -1) { cfg.h = Math.max(0.05, drag.h - dy); cfg.y = drag.y + drag.h - cfg.h; }
        layout();
        try { localStorage.setItem(STORE, JSON.stringify(cfg)); } catch (x) {}
      });
      var stop = function () { drag = null; };
      frame.addEventListener('pointerup', stop); frame.addEventListener('pointercancel', stop);
    }
    layout();
    window.addEventListener('resize', layout);
    window.addEventListener('load', layout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  }

  /* The hero stays pinned for two screens of scrolling.
     First: the plant and the story fade to white, the page links and the name stay (the second screen).
     Then the exit parallax: the second screen lingers and fades while the products slide over it. */
  function initHeroParallax() {
    var hero = document.querySelector('.hero');
    var content = hero && hero.querySelector('.hero__content');
    if (!content) return;
    var second = hero.querySelector('.hero__second');
    var plants = hero.querySelectorAll('.hero__plant');
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var eased = window.scrollY, running = false;
    function clamp(v) { return Math.min(1, Math.max(0, v)); }

    function frame() {
      var y = window.scrollY;
      eased += (y - eased) * (still ? 1 : 0.14);
      if (Math.abs(y - eased) < 0.5) eased = y;

      var h = hero.offsetHeight;
      var q = clamp(eased / h);              // first screen -> second
      var p = clamp((eased - h) / h);        // second screen -> products
      // the first screen leaves in layers, one after another: story, then plant, then the dots rise in
      function layer(from, to) { var t = clamp((q - from) / (to - from)); return t * t * (3 - 2 * t); }
      var story = layer(0, 0.5), plant = layer(0.18, 0.78), dots = layer(0.42, 1);
      var move = still ? 0 : h;

      // the second screen is the first one's negative: the paper darkens as you go, and the ink turns white half way
      var night = layer(0.2, 0.7), paper = Math.round(255 * (1 - night));
      hero.style.setProperty('--paper', 'rgb(' + paper + ',' + paper + ',' + paper + ')');
      hero.style.setProperty('--hero-ink', night > 0.5 ? '#ffffff' : '#000000');
      hero.style.setProperty('--no', (1 - story).toFixed(3));
      hero.style.setProperty('--ny', (-move * 0.05 * story).toFixed(1) + 'px');
      hero.style.setProperty('--nb', (still ? 0 : 6 * story).toFixed(1) + 'px');
      for (var i = 0; i < plants.length; i++) {
        plants[i].style.setProperty('--po', (1 - plant).toFixed(3));
        if (p === 0) {
          plants[i].style.setProperty('--py', (-move * 0.14 * plant).toFixed(1) + 'px');
          plants[i].style.setProperty('--ps', (1 + (still ? 0 : 0.07 * plant)).toFixed(3));
        }
      }
      if (second) {
        second.style.opacity = dots.toFixed(3);
        second.style.visibility = dots < 0.01 ? 'hidden' : 'visible';
        second.style.transform = 'translate3d(0,' + (move * 0.07 * (1 - dots)).toFixed(1) + 'px,0)';
      }
      hero.classList.toggle('plant-off', plant >= 0.98 || p >= 0.98);   // stop rendering the 3D plant once it is gone

      if (!still) {
        var lift = Math.min(p * h, Math.max(0, y - h) * 2);
        var fill = hero.clientWidth / content.offsetWidth - 1;
        hero.style.transform = 'translate3d(0,' + (-lift * 0.35) + 'px,0)';
        hero.style.opacity = String(1 - p);
        content.style.transform = 'translate3d(0,' + (-lift * 0.8) + 'px,0) scale(' + (1 + fill * Math.min(1, p * 2.5)) + ')';
        content.style.opacity = String(Math.max(0, 1 - p * 1.5));
      }

      if (eased !== y) requestAnimationFrame(frame); else running = false;
    }
    function start() {
      if (!running) { running = true; requestAnimationFrame(frame); }
    }
    window.addEventListener('scroll', start, { passive: true });
    window.addEventListener('resize', start);
    start();
  }

  /* One swipe, one screen: hero -> second screen -> products, and back the same way. */
  function initHeroSnap() {
    var hero = document.querySelector('.hero'), cat = document.getElementById('catalog');
    if (!hero || !cat) return;
    var last = window.scrollY, dir = 1, snapping = false, timer = 0, owns = false, lastWheel = 0;
    var raf = 0, gliding = false, touching = false;
    function end() { return cat.getBoundingClientRect().top + window.scrollY; }          // where the catalog starts
    function between(y) { return y > 4 && y < end() - 8 && Math.abs(y - hero.offsetHeight) > 8; }
    function next(y, d) {
      var mid = hero.offsetHeight;
      return d > 0 ? (y < mid - 8 ? mid : end()) : (y > mid + 8 ? mid : 0);
    }
    function hold() {                                            // stay locked until the scroll has come to rest
      snapping = true;
      clearTimeout(timer);
      var prev = -1;
      (function settle() {
        timer = setTimeout(function () {
          var now = window.scrollY;
          if (gliding || touching || Math.abs(now - prev) > 1) { prev = now; settle(); return; }
          snapping = false; last = now;
          if (between(now)) go(next(now, dir));                  // a flick stopped half way: finish the move
        }, 140);
      })();
    }
    function stop() { cancelAnimationFrame(raf); gliding = false; }
    function go(top) {                                           // an unhurried glide, easing in and out
      hold(); stop();
      if (reduceMotion) { window.scrollTo({ top: top, behavior: 'instant' }); return; }
      var from = window.scrollY, screen = hero.offsetHeight, start = null;
      var full = Math.max(from, top) <= screen + 8 ? 1700 : 1200;       // first screen <-> second is the slow one
      var ms = Math.max(500, full * Math.min(1, Math.abs(top - from) / screen));
      gliding = true;
      raf = requestAnimationFrame(function move(now) {
        if (start === null) start = now;
        var t = Math.min(1, (now - start) / ms);
        window.scrollTo({ top: from + (top - from) * (1 - Math.cos(Math.PI * t)) / 2, behavior: 'instant' });
        if (t < 1) raf = requestAnimationFrame(move); else gliding = false;
      });
    }
    // a finger on the glass is in charge: the glide waits until it lifts
    window.addEventListener('touchstart', function () { touching = true; stop(); }, { passive: true });
    function lift(e) {
      if (e.touches.length) return;
      touching = false;
      if (between(window.scrollY)) go(next(window.scrollY, dir));
    }
    window.addEventListener('touchend', lift, { passive: true });
    window.addEventListener('touchcancel', lift, { passive: true });

    // mouse wheel / trackpad: one gesture moves exactly one screen (its momentum is swallowed)
    if (!/[?&](place|text)(=|&|$)/.test(location.search)) window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      if (e.target.closest && e.target.closest('.bag-wrap, .mobile-menu')) return;
      var now = performance.now();
      if (now - lastWheel > 180) owns = false;
      lastWheel = now;
      if (owns || snapping) { e.preventDefault(); return; }
      var y = window.scrollY, d = e.deltaY > 0 ? 1 : -1, limit = end();
      if (!(d > 0 ? y < limit - 8 : y > 4 && y <= limit + 8)) return;
      e.preventDefault();
      if (Math.abs(e.deltaY) < 4) return;
      owns = true; dir = d;
      go(next(y, d));
    }, { passive: false });

    // touch, keys and the scrollbar
    window.addEventListener('scroll', function () {
      var y = window.scrollY, moved = y - last;
      last = y;
      if (!moved) return;
      dir = moved > 0 ? 1 : -1;
      if (!snapping && !touching && between(y)) go(next(y, dir));
    }, { passive: true });

    // a link straight to the products (or back to the top) is not to be stopped at the second screen
    document.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a[href$="#catalog"], a[href="#top"]')) { stop(); hold(); }
    });
    // arriving on a link to the products: go straight there, never stopping on the way
    if (location.hash === '#catalog') {
      var moved = false;
      ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (k) { window.addEventListener(k, function () { moved = true; }, { once: true, passive: true }); });
      var jump = function () { if (!moved) { hold(); window.scrollTo({ top: end(), behavior: 'instant' }); last = window.scrollY; } };
      jump(); window.addEventListener('load', jump);
    } else if (location.hash) hold();
  }

  /* ---------------------------------------------------------------------
     EVENT DELEGATION
     --------------------------------------------------------------------- */
  function initDelegation() {
    document.addEventListener('click', function (e) {
      // a plant: taps and the keyboard open its card (a mouse click on a hover device does nothing extra)
      var tog = e.target.closest ? e.target.closest('.zz__toggle') : null;
      if (tog) {
        var tu = tog.closest('.zz');
        if (tu && !(e.detail > 0 && hoverCapable())) toggleOpen(tu);
        return;
      }
      // a click anywhere outside the plants closes a card that was opened by tap / keyboard
      if (!(e.target.closest && e.target.closest('.zz'))) closeOpen();

      var t = e.target.closest ? e.target.closest('[data-add],[data-wish],[data-cat],[data-bag-toggle],[data-inc],[data-dec],[data-remove],[data-clear],[data-confirm]') : null;
      if (!t) return;
      if (t.hasAttribute('data-add')) addToCart(t.getAttribute('data-add'));
      else if (t.hasAttribute('data-wish')) { var wid = t.getAttribute('data-wish'); toggleWishlist(wid); syncItem(wid); }
      else if (t.hasAttribute('data-cat')) { activeCategory = t.getAttribute('data-cat'); renderChips(); renderGrid(); }
      else if (t.hasAttribute('data-bag-toggle')) toggleBag();
      else if (t.hasAttribute('data-inc')) incItem(t.getAttribute('data-inc'));
      else if (t.hasAttribute('data-dec')) decItem(t.getAttribute('data-dec'));
      else if (t.hasAttribute('data-remove')) removeItem(t.getAttribute('data-remove'));
      else if (t.hasAttribute('data-clear')) clearBag();
      else if (t.hasAttribute('data-confirm')) confirmOrder();
    });
  }

  /* ---------------------------------------------------------------------
     PRODUCT PAGE (product.html?id=…)
     --------------------------------------------------------------------- */
  function renderProduct() {
    var host = document.getElementById('product');
    if (!host) return;
    var id = (location.search.match(/[?&]id=([^&]+)/) || [])[1];
    var it = findProduct(id ? decodeURIComponent(id) : 1) || findProduct(1);
    var kind = KINDS[it.kind], wished = !!wishlist[it.id];
    document.title = it.name + ' — Aranya Archive';
    var tale = (window.ARANYA_STORIES || {})[it.id];

    var care = it.hasCare ? '<p class="pdp__careline">' + esc(it.lightText) + ' / ' + esc(WATER_LINE[it.water]) + '</p>' +
      '<div class="pdp__care"><div><span>Light</span><strong>' + esc(it.lightText) + '</strong></div>' +
      '<div><span>Water</span><strong>' + esc(it.waterText) + '</strong></div></div>' : '';

    var list = kindItems(it.kind), at = 0, i;
    for (i = 0; i < list.length; i++) if (String(list[i].id) === String(it.id)) at = i;
    var after = list.slice(at + 1).concat(list.slice(0, at));                  // the ones that follow it, going round
    var same = after.filter(function (o) { return o.cat === it.cat; });
    var more = same.concat(after.filter(function (o) { return o.cat !== it.cat; })).slice(0, 4);

    host.innerHTML =
      '<nav class="pdp__crumbs" aria-label="Breadcrumb"><a href="' + kind.href + '">' + kind.label + '</a>' +
        (it.hasCare ? '<span>/</span><span>' + esc(it.catLabel) + '</span>' : '') + '<span>/</span><span>' + esc(it.name) + '</span></nav>' +
      '<article class="pdp__sheet">' +
        '<a class="pdp__close" href="' + kind.href + '" aria-label="Close">×</a>' +
        '<div class="pdp__media"><img style="' + it.fit + '" src="' + esc(it.img) + '" alt="' + esc(it.name) + '" width="500" height="500" fetchpriority="high"></div>' +
        '<i class="pdp__notch pdp__notch--top" aria-hidden="true"></i><i class="pdp__notch pdp__notch--bottom" aria-hidden="true"></i>' +
        '<div class="pdp__info">' +
          '<h1 class="pdp__name">' + esc(it.name) + '</h1>' +
          '<p class="pdp__cat">[ ' + esc(it.catLabel) + ' ]</p>' +
          '<p class="pdp__price">' + fINR(it.price) + '</p>' +
          '<p class="pdp__desc">' + esc(it.desc) + '</p>' +
          (tale ? '<div class="pdp__story"><span class="pdp__label">[ The legend ]</span><p class="pdp__tale" lang="en">' + esc(tale) + '</p></div>' : '') +
          care +
          '<div class="pdp__buy">' +
            '<div class="pdp__actions">' +
              '<div class="pdp__qty"><button type="button" data-step="-1" aria-label="Fewer">−</button><span id="qty">1</span><button type="button" data-step="1" aria-label="More">+</button></div>' +
              '<button type="button" class="pdp__add">[+] Add to bag</button>' +
              '<button type="button" class="card__wish' + (wished ? ' is-wished' : '') + '" data-wish="' + esc(it.id) + '" aria-label="Save to wishlist" aria-pressed="' + wished + '"></button>' +
            '</div>' +
            '<p class="pdp__note">Orders are confirmed with you on WhatsApp</p>' +
          '</div>' +
        '</div>' +
      '</article>' +
      '<section class="pdp__more"><h2>More ' + esc(it.hasCare ? it.catLabel.toLowerCase() : kind.label.toLowerCase()) + '</h2>' +
        '<div class="grid">' + more.map(cardHTML).join('') + '</div></section>';

    var qty = 1, out = host.querySelector('#qty'), add = host.querySelector('.pdp__add'), timer;
    host.querySelector('.pdp__qty').addEventListener('click', function (e) {
      var b = e.target.closest('[data-step]');
      if (!b) return;
      qty = Math.min(20, Math.max(1, qty + Number(b.getAttribute('data-step'))));
      out.textContent = qty;
    });
    add.addEventListener('click', function () {
      addToCart(it.id, qty);
      add.textContent = '[\u2713] Added';
      clearTimeout(timer);
      timer = setTimeout(function () { add.textContent = '[+] Add to bag'; }, 1600);
    });
    var close = host.querySelector('.pdp__close');
    close.addEventListener('click', function (e) {               // back to where you were, scrolled where you left it
      if (document.referrer.indexOf(location.origin + '/') === 0 && history.length > 1) { e.preventDefault(); history.back(); }
    });
    fadePictures(host);
    enter(host.querySelectorAll('.pdp__more h2, .pdp__more .card'));

    /* beside the picture, the legend is set as large as fills the card without stretching it */
    var info = host.querySelector('.pdp__info'), words = host.querySelector('.pdp__tale'), buy = host.querySelector('.pdp__buy');
    function fitTale() {
      if (!words) return;
      words.style.fontSize = '';
      if (!window.matchMedia('(min-width: 1000px)').matches) return;
      var room = Math.max(600, Math.min(720, window.innerHeight - 160)), size = 13;
      var bottom = parseFloat(getComputedStyle(info).paddingBottom);
      buy.style.marginTop = '0';
      while (size <= 20) {
        words.style.fontSize = size + 'px';
        if (buy.offsetTop + buy.offsetHeight + bottom > room) break;
        size += 0.5;
      }
      words.style.fontSize = Math.max(13, size - 0.5) + 'px';
      buy.style.marginTop = '';
    }
    fitTale();
    window.addEventListener('resize', fitTale);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitTale);
  }

  /* The last screen plays its entrance each time it comes into view */
  function initFooter() {
    var foot = document.querySelector('.footer');
    if (!foot || !window.IntersectionObserver || reduceMotion) return;
    foot.classList.add('will-enter');
    new IntersectionObserver(function (entries) {
      var e = entries[entries.length - 1];
      if (e.intersectionRatio >= 0.25) foot.classList.add('is-in');
      else if (!e.isIntersecting) foot.classList.remove('is-in');
    }, { threshold: [0, 0.25] }).observe(foot);
  }

  /* Newsletter / consultation form */
  function initConsultForm() {
    var form = document.querySelector('.footer__form');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = form.querySelector('input');
      var btn = form.querySelector('button');
      if (input && input.value.trim()) {
        btn.textContent = 'Thank you ✓';
        emit('aranya:inquiry', { email: input.value.trim() });
        input.value = '';
        setTimeout(function () { btn.textContent = 'Inquire'; }, 2200);
      }
    });
  }

  /* ---------------------------------------------------------------------
     INIT
     --------------------------------------------------------------------- */
  function init() {
    gridEl = document.getElementById('grid');
    chipsEl = document.getElementById('chips');
    searchInput = document.getElementById('search');
    countEl = document.getElementById('count');
    bagWrap = document.getElementById('bag');

    if (searchInput) {
      var searchTimer;
      searchInput.addEventListener('input', function () {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(function () { searchTerm = searchInput.value.trim(); renderGrid(true); }, 140);
      });
    }

    renderChips();
    enter(document.querySelectorAll('.catalog__kicker, .catalog__headline, .catalog__count, .chip, .controls__search'));
    renderGrid();
    renderProduct();
    initField();
    renderBag();
    initNav();
    initHeroNote();
    initHeroParallax();
    initHeroSnap();
    initDelegation();
    if (bagWrap) bagWrap.addEventListener('click', function (e) { if (e.target === bagWrap && bagOpen) toggleBag(); });
    initConsultForm();
    initFooter();
    initFlight();
  }

  /* What the accounts script (account.js) is allowed to see and change */
  window.AranyaStore = {
    get: function () { return { bag: bag, wishlist: wishlist }; },
    set: function (newBag, newWish) {          // from the profile: no change event, or it would save straight back
      bag = cleanBag(newBag); wishlist = newWish;
      try { localStorage.setItem(LS_BAG, JSON.stringify(bag)); localStorage.setItem(LS_WISH, JSON.stringify(wishlist)); } catch (e) {}
      if (!Object.keys(bag).length) bagOpen = false;
      var hearts = document.querySelectorAll('[data-wish]');
      for (var i = 0; i < hearts.length; i++) syncItem(hearts[i].getAttribute('data-wish'));
      renderBag();
    },
    product: findProduct,
    add: addToCart,
    unlove: function (id) { if (wishlist[id]) { toggleWishlist(id); syncItem(id); } }
  };
  /* tapping a card: its picture is the one that travels to the product page */
  function initFlight() {
    document.addEventListener('click', function (e) {
      var link = e.target.closest && e.target.closest('.card__media, .card__name a');
      if (!link) return;
      var img = link.closest('.card').querySelector('.card__plant img');
      Array.prototype.forEach.call(document.querySelectorAll('.pdp__media img'), function (other) { other.style.viewTransitionName = 'none'; });
      if (img) img.style.viewTransitionName = 'product-picture';
    });
    window.addEventListener('pageshow', function () {          // coming back: no two pictures may share the name
      Array.prototype.forEach.call(document.querySelectorAll('.card__plant img, .pdp__media img'), function (img) { img.style.viewTransitionName = ''; });
    });
  }
  function loadAccounts() {                    // sign-in waits until the page itself has arrived
    function add() {
      var s = document.createElement('script');
      s.type = 'module'; s.src = 'assets/js/account.js?v=3';
      document.body.appendChild(s);
    }
    function soon() { window.requestIdleCallback ? requestIdleCallback(add, { timeout: 2000 }) : setTimeout(add, 600); }
    if (document.readyState === 'complete') soon(); else window.addEventListener('load', soon);
  }

  function start() { init(); loadAccounts(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
