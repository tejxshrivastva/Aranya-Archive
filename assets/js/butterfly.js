/* Two monarchs, on the product section of every page (and on butterfly-test.html): assets/butterfly/butterfly.glb (made by tools/make-butterfly.py).
   Each one keeps changing how it flies (wandering, loops, spirals, figures of eight, zigzags), now and then
   the two circle each other, and they perch on the screen for never more than 2.5 seconds. Every wing is bent
   point by point: tips trail the root, hind wings follow the fore wings, the wing twists as it meets the air.
   Positions are in px from the middle of the window, y upwards.

   On the site they live only in the product section: the canvas is clipped to whatever part of it is on
   screen, clicks pass straight through, and a butterfly that has sat down scrolls with the page. */
const section = document.getElementById('catalog') || document.getElementById('product');
let canvas = document.getElementById('butterfly');                  // the test page brings its own
const onSite = !canvas;

let WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, GLTFLoader;
let renderer, scene, camera;
const MODEL_SPAN = 1.9, HINGE = 0.055, CAM = 15;
const UP = 1.36, DOWN = -0.52, GLIDE = 0.36, DOWNSTROKE = 0.45;    // wing angles (radians)
const PERCH_MIN = 1.1, PERCH_MAX = 2.2;                             // seconds sitting still

let W = 1, H = 1, unit = 1;                                        // unit: world units per screen px
function resize() {
  W = canvas.clientWidth || window.innerWidth; H = canvas.clientHeight || window.innerHeight;
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  unit = 2 * CAM * Math.tan(camera.fov * Math.PI / 360) / H;
}

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);
const near = (k, dt) => 1 - Math.exp(-k * dt);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function stroke(p) {
  p -= Math.floor(p);
  return p < DOWNSTROKE ? UP + (DOWN - UP) * ease(p / DOWNSTROKE)
    : DOWN + (UP - DOWN) * ease((p - DOWNSTROKE) / (1 - DOWNSTROKE));
}

/* ---------- where they may fly ---------- */
const box = { l: 0, r: 0, t: 0, b: 0 };                             // the room, in butterfly coordinates
const header = document.querySelector('.site-header');
const footer = document.querySelector('.footer');
let clip = '';

/* returns how far the page moved the section since last time, or null when there is no room to fly */
let lastTop = null;
function measure() {
  let from = 0, to = H - 58, moved = 0;                             // test page: clear of the buttons
  if (onSite) {
    const s = section.getBoundingClientRect();
    const end = footer ? Math.min(s.bottom, footer.getBoundingClientRect().top) : s.bottom;
    const seenFrom = clamp(s.top, 0, H), seenTo = clamp(end, 0, H);
    const cut = `inset(${Math.round(seenFrom)}px 0 ${Math.round(H - seenTo)}px 0)`;
    if (cut !== clip) canvas.style.clipPath = clip = cut;
    const under = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
    from = Math.max(seenFrom, under); to = seenTo;
    moved = lastTop === null ? 0 : s.top - lastTop;
    lastTop = s.top;
  }
  if (to - from < 150) return null;
  box.l = -Math.max(40, W / 2 - 34); box.r = -box.l;
  box.t = H / 2 - from - 30; box.b = H / 2 - to + 30;
  return moved;
}
const inRoom = (x, y) => x >= box.l - 12 && x <= box.r + 12 && y >= box.b - 12 && y <= box.t + 12;

/* ---------- one butterfly ---------- */
function rig() {
  const root = new Group(), plane = new Group(), yaw = new Group(), align = new Group(), body = new Group();
  align.rotation.order = 'ZYX';
  align.rotation.set(Math.PI / 2, 0, Math.PI);
  root.add(plane); plane.add(yaw); yaw.add(align); align.add(body); scene.add(root);
  return { root, plane, yaw, body };
}

function make(parts, o) {
  const fly = rig();
  const wings = [], tints = [];
  parts.forEach((m, n) => {
    const geometry = o.first ? m.geometry : m.geometry.clone();
    const material = m.material.clone();
    const mesh = new Mesh(geometry, material);
    mesh.name = m.name; mesh.frustumCulled = false;
    fly.body.add(mesh); tints.push(material);
    if (m.name.indexOf('wing') !== 0) return;
    const pos = geometry.attributes.position;
    const rest = Float32Array.from(pos.array);
    const side = m.name.indexOf('left') > -1 ? -1 : 1;
    let y0 = 0, count = 0, far = 0, fy = 0;
    for (let i = 0; i < rest.length; i += 3) {
      const r = Math.abs(rest[i]) - HINGE;
      if (r < 0.04) { y0 += rest[i + 1]; count++; }
      if (r > far) { far = r; fy = rest[i + 1]; }
    }
    y0 /= count || 1;
    const held = Math.atan2(fy - y0, far);                          // the angle the model holds its wings at
    const pts = [];
    for (let i = 0; i < rest.length; i += 3) {
      const r = Math.max(0, Math.abs(rest[i]) - HINGE), h = rest[i + 1] - y0, z = rest[i + 2];
      const hind = clamp(-z / 0.3, 0, 1);
      pts.push({ d: Math.hypot(r, h), a: r ? Math.atan2(h, r) - held : Math.atan2(h, 1e-6),
                 lag: 0.17 * r + 0.045 * hind, twist: 0.055 * clamp(z / 0.4, -1, 1) * r });
    }
    wings.push({ pos, pts, side, y0 });
  });

  return {
    fly, wings, tints,
    span: o.span, pace: o.pace, turnDir: o.turnDir,
    x: o.x, y: o.y, vx: o.vx, vy: o.vy,
    move: 'wander', u: 0, len: rand(1.5, 3), moves: 0,
    heading: 0, bank: 0, beat: Math.random(), rate: 2.6, glide: 0, bout: rand(1, 2.5), gliding: false,
    settle: 0, seed: rand(0, 20), cx: 0, cy: 0, a: 0, r: 60, gx: 0, gy: 0, phase: 0
  };
}

const flock = [];
let t = 0, danceIn = rand(7, 11);
const dance = { x: 0, y: 0, vx: 0, vy: 0, a: 0, dir: 1 };

const flying = (b) => b.move !== 'perch' && b.move !== 'land';

/* a spot to head for, or to sit on: on screen and not on top of the other one */
function spot(b, far) {
  let x = 0, y = 0;
  for (let n = 0; n < 16; n++) {
    x = rand(box.l, box.r); y = rand(box.b, box.t);
    const clear = flock.every((o) => o === b || Math.hypot(x - o.x, y - o.y) > 90);
    if (clear && Math.hypot(x - b.x, y - b.y) > far && Math.hypot(x - b.x, y - b.y) < 520) break;
  }
  return [x, y];
}

function begin(b, move) {
  b.move = move; b.u = 0;
  const dir = Math.atan2(b.vy, b.vx);
  if (move === 'wander' || move === 'zigzag') {
    [b.gx, b.gy] = spot(b, 160);
    b.len = rand(2, 4);
  } else if (move === 'loop' || move === 'spiral') {
    b.turnDir = Math.random() < 0.5 ? -1 : 1;
    b.r = move === 'loop' ? rand(48, 92) : rand(80, 110);
    b.a = dir - b.turnDir * Math.PI / 2;                            // start the circle where it already is
    b.cx = b.x - Math.cos(b.a) * b.r; b.cy = b.y - Math.sin(b.a) * b.r;
    b.len = move === 'loop' ? rand(2.6, 4.6) : rand(3.2, 4.2);
  } else if (move === 'eight') {
    b.r = rand(70, 120); b.a = 0; b.cx = b.x; b.cy = b.y; b.phase = dir;
    b.len = rand(3.6, 5);
  } else if (move === 'land') {
    [b.gx, b.gy] = spot(b, 70);
    b.len = 9;
  } else if (move === 'perch') {
    b.len = rand(PERCH_MIN, PERCH_MAX);
    b.vx = 0; b.vy = 0;
  } else if (move === 'takeoff') {
    const to = rand(0.25, 0.75) * Math.PI;                           // up and away
    b.gx = Math.cos(to); b.gy = Math.sin(to);
    if (b.y > box.t - 90) b.gy = -b.gy;
    b.len = 0.55;
  }
}

function next(b) {
  if (b.move === 'land') return begin(b, 'perch');
  if (b.move === 'perch') return begin(b, 'takeoff');
  b.moves++;
  if (b.move !== 'takeoff' && (b.moves >= 2 || Math.random() < 0.4)) { b.moves = 0; return begin(b, 'land'); }
  const pick = ['wander', 'loop', 'spiral', 'eight', 'zigzag'].filter((m) => m !== b.move);
  begin(b, pick[Math.floor(Math.random() * pick.length)]);
}

/* where the butterfly wants to be going, in px a second */
function wish(b, i, dt) {
  const speed = (112 + 30 * Math.sin(t * 0.6 + b.seed)) * b.pace;
  const towards = (x, y) => { const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d, d]; };
  const follow = (px, py, vx, vy) => [vx + (px - b.x) * 2.4, vy + (py - b.y) * 2.4];
  if (b.move === 'wander' || b.move === 'zigzag') {
    const [ux, uy, d] = towards(b.gx, b.gy);
    if (d < 50) b.u = b.len;
    const sway = b.move === 'zigzag' ? 140 * Math.sin(b.u * 6.2) : 34 * Math.sin(b.u * 2.3 + b.seed);
    return [ux * speed - uy * sway, uy * speed + ux * sway, 1.6];
  }
  if (b.move === 'loop' || b.move === 'spiral') {
    let r = b.r, dr = 0;
    if (b.move === 'spiral') {                                       // wind in, then out again
      const s = b.u / b.len;
      r = 22 + (b.r - 22) * Math.abs(1 - 2 * s);
      dr = (s < 0.5 ? -2 : 2) * (b.r - 22) / b.len;
      b.cy += 14 * dt;
    }
    const w = b.turnDir * clamp(speed * 1.1 / Math.max(r, 30), 1.2, 4.2);
    b.a += w * dt;
    const c = Math.cos(b.a), s = Math.sin(b.a);
    return [...follow(b.cx + c * r, b.cy + s * r, -s * r * w + c * dr, c * r * w + s * dr), 6];
  }
  if (b.move === 'eight') {
    const w = speed * 0.85 / b.r;
    b.a += w * dt;
    const c = Math.cos(b.phase), s = Math.sin(b.phase);
    const lx = b.r * Math.sin(b.a), ly = b.r * 0.55 * Math.sin(2 * b.a);
    const lvx = b.r * Math.cos(b.a) * w, lvy = b.r * 1.1 * Math.cos(2 * b.a) * w;
    return [...follow(b.cx + lx * c - ly * s, b.cy + lx * s + ly * c, lvx * c - lvy * s, lvx * s + lvy * c), 6];
  }
  if (b.move === 'dance') {                                          // the two wind round each other
    const r = 36 + 12 * Math.sin(b.u * 2.1), w = dance.dir * 3.3, a = dance.a + b.phase;
    return [...follow(dance.x + Math.cos(a) * r, dance.y + Math.sin(a) * r,
                      dance.vx - Math.sin(a) * r * w, dance.vy + Math.cos(a) * r * w), 6];
  }
  if (b.move === 'land') {
    const [ux, uy, d] = towards(b.gx, b.gy);
    const v = Math.min(speed, d * 2.6 + 22);
    const swerve = Math.min(60, d * 0.5) * Math.sin(b.u * 4 + b.seed);    // flutters in, not on a ruler
    if (d < 3.5) { b.x = b.gx; b.y = b.gy; b.u = b.len; }
    return [ux * v - uy * swerve * (d > 24 ? 1 : 0), uy * v + ux * swerve * (d > 24 ? 1 : 0), d < 40 ? 10 : 3.2];
  }
  return [b.gx * 165, b.gy * 165, 7];                                 // takeoff
}

function update(dt) {
  t += dt;

  /* every so often the two meet and dance */
  danceIn -= dt;
  if (danceIn <= 0 && flock.length === 2 && flock.every((b) => flying(b) && b.move !== 'takeoff')) {
    const mx = Math.min(60, (box.r - box.l) / 2), my = Math.min(60, (box.t - box.b) / 2);
    dance.x = clamp((flock[0].x + flock[1].x) / 2, box.l + mx, box.r - mx);
    dance.y = clamp((flock[0].y + flock[1].y) / 2, box.b + my, box.t - my);
    const aim = spot(flock[0], 120), d = Math.hypot(aim[0] - dance.x, aim[1] - dance.y) || 1;
    dance.vx = (aim[0] - dance.x) / d * 34; dance.vy = (aim[1] - dance.y) / d * 34;
    dance.a = Math.atan2(flock[0].y - dance.y, flock[0].x - dance.x);
    dance.dir = Math.random() < 0.5 ? -1 : 1;
    const len = rand(3.6, 5.2);
    flock.forEach((b, i) => { b.move = 'dance'; b.u = 0; b.len = len; b.phase = i * Math.PI; });
    danceIn = rand(14, 22);
  }
  if (flock.some((b) => b.move === 'dance')) {
    dance.a += dance.dir * 3.3 * dt;
    const mx = Math.min(50, (box.r - box.l) / 2), my = Math.min(50, (box.t - box.b) / 2);
    dance.x = clamp(dance.x + dance.vx * dt, box.l + mx, box.r - mx);
    dance.y = clamp(dance.y + dance.vy * dt, box.b + my, box.t - my);
  }

  flock.forEach((b, i) => {
    b.u += dt;
    if (b.u >= b.len) next(b);

    if (b.move !== 'perch') {
      let [wx, wy, resp] = wish(b, i, dt);
      /* keep off each other and off the edges */
      flock.forEach((o) => {
        if (o === b || b.move === 'land') return;
        const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy) || 1;
        if (d < 48) { wx += dx / d * (48 - d) * 5; wy += dy / d * (48 - d) * 5; }
      });
      wx += (Math.max(0, box.l - b.x) - Math.max(0, b.x - box.r)) * 7;
      wy += (Math.max(0, box.b - b.y) - Math.max(0, b.y - box.t)) * 7;
      const v = Math.hypot(wx, wy);
      if (v > 300) { wx *= 300 / v; wy *= 300 / v; }
      b.vx += (wx - b.vx) * near(resp, dt);
      b.vy += (wy - b.vy) * near(resp, dt);
      b.x = clamp(b.x + b.vx * dt, -W / 2 + 22, W / 2 - 22);
      b.y = clamp(b.y + (b.vy - b.glide * 14) * dt, -H / 2 + 22, H / 2 - 22);
    }

    /* short glides between bouts of beating, only on the unhurried paths */
    b.bout -= dt;
    if (b.bout <= 0) { b.gliding = !b.gliding; b.bout = b.gliding ? rand(0.3, 0.85) : rand(1.4, 3.2); }
    const may = b.move === 'wander' || b.move === 'eight' || b.move === 'loop';
    b.glide += ((b.gliding && may ? 1 : 0) - b.glide) * near(7, dt);
    const rate = { wander: 2.55, loop: 2.95, spiral: 3.15, eight: 2.75, zigzag: 3.3, dance: 3.35, land: 2.4, takeoff: 4.1, perch: 0 }[b.move];
    b.rate += (rate * b.pace + 0.25 * Math.sin(t * 1.9 + b.seed) - b.rate) * near(5, dt);

    /* how far it has come to rest on the page */
    let rest = 0;
    if (b.move === 'perch') rest = 1;
    else if (b.move === 'land') rest = 0.55 * clamp(1 - Math.hypot(b.gx - b.x, b.gy - b.y) / 34, 0, 1);
    b.settle += (rest - b.settle) * near(rest > b.settle ? 9 : 11, dt);
    b.beat += dt * b.rate * (1 - 0.9 * b.glide) * (1 - b.settle);

    const sp = Math.hypot(b.vx, b.vy);
    let turn = 0;
    if (b.move !== 'perch' && sp > 18) {
      turn = wrap(Math.atan2(b.vy, b.vx) - Math.PI / 2 - b.heading);
      b.heading += turn * near(7, dt);
    }
    b.bank += (clamp(-turn * 1.1, -0.6, 0.6) * (1 - b.settle) - b.bank) * near(5, dt);
  });
}

function draw() {
  flock.forEach((b) => {
    const air = 1 - b.settle;
    /* sitting: wings shut on touching down, spread slowly, and close again before leaving */
    const perch = 0.72 + 0.6 * Math.cos((b.move === 'perch' ? b.u : 0) * Math.PI * 2 / 1.55);

    b.wings.forEach((w) => {
      const arr = w.pos.array;
      for (let i = 0, j = 0; i < arr.length; i += 3, j++) {
        const q = w.pts[j];
        let flap = stroke(b.beat - q.lag);
        const turn = (stroke(b.beat - q.lag + 0.015) - stroke(b.beat - q.lag - 0.015)) / (0.03 * (UP - DOWN));
        flap += q.twist * turn * (1 - b.glide);
        flap += (GLIDE + 0.03 * Math.sin(t * 9 + q.lag * 40) - flap) * b.glide;
        const a = q.a + flap * air + perch * b.settle;
        arr[i] = w.side * (HINGE + q.d * Math.cos(a));
        arr[i + 1] = w.y0 + q.d * Math.sin(a);
      }
      w.pos.needsUpdate = true;
    });

    const th = (stroke(b.beat) * (1 - b.glide) + GLIDE * b.glide) * air + perch * b.settle;
    const light = 0.84 + 0.16 * Math.max(0, Math.cos(th - 0.25));
    b.tints.forEach((m) => m.color.setScalar(light));

    const bounce = (0.42 - stroke(b.beat + 0.06)) * 0.2 * b.span * (1 - b.glide) * air;
    const drift = (Math.sin(t * 2.1 + b.seed) * 0.2 + Math.sin(t * 3.7 + b.seed * 2) * 0.1) * b.span * air;
    const depth = 1 + (0.05 * Math.sin(t * 0.41 + b.seed) + 0.02 * Math.sin(t * 1.3)) * air;
    const x = b.x + Math.sin(t * 1.7 + b.seed) * 0.12 * b.span * air, y = b.y + bounce + drift;
    const scale = b.span * unit / MODEL_SPAN * depth;
    b.fly.root.position.set(x * unit, y * unit, 0);
    b.fly.root.scale.setScalar(scale);

    const r = b.fly;
    r.plane.rotation.x = -0.82 + 0.6 * b.settle;                       // lies flat against the page to rest
    r.yaw.rotation.set(0.16 * Math.sin(t * 0.8 + b.seed) * air, b.bank, b.heading + 0.07 * Math.sin(t * 5.1 + b.seed) * air);
    r.body.rotation.x = 0.17 * Math.sin((b.beat + 0.2) * Math.PI * 2) * (1 - b.glide) * air;
  });
  renderer.render(scene, camera);
}

/* fly in from one side */
function enter(b, i) {
  const side = i ? 1 : -1;
  b.x = side * (W / 2 - 22); b.y = rand(box.b, box.t);
  b.vx = -side * 90; b.vy = rand(-30, 50);
  b.settle = 0; b.moves = 0;
  begin(b, 'wander');
}

/* the page scrolled: a sitting butterfly goes with it, one left far behind comes back in */
function follow(moved) {
  flock.forEach((b, i) => {
    if (b.move === 'perch') {
      b.y -= moved;
      if (!inRoom(b.x, b.y)) begin(b, 'takeoff');
    } else if (b.move === 'land') {
      b.gy -= moved;
      if (!inRoom(b.gx, b.gy)) [b.gx, b.gy] = spot(b, 70);
    }
    if (b.y < box.b - 240 || b.y > box.t + 240) enter(b, i);
  });
}

let last = null, running = 0, away = true;
function frame(now) {
  const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000);
  last = now;
  const moved = measure();
  if (moved === null) {
    away = true;
    canvas.classList.remove('is-ready');
    if (onSite) canvas.style.opacity = 0;
  } else {
    if (away) { flock.forEach(enter); away = false; canvas.classList.add('is-ready'); if (onSite) canvas.style.opacity = 1; }
    else follow(moved);
    update(dt);
    draw();
  }
  running = requestAnimationFrame(frame);
}
const play = () => { if (!running) { last = null; running = requestAnimationFrame(frame); } };
const stop = () => { cancelAnimationFrame(running); running = 0; away = true; lastTop = null; if (onSite) canvas.style.opacity = 0; };

async function load() {
  try {
    ({ WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, GLTFLoader } = await import('../vendor/three-plant.min.js'));
    if (onSite) {
      canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;z-index:50;pointer-events:none;opacity:0;transition:opacity .5s;';
      document.body.appendChild(canvas);
    }
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2));
    scene = new Scene();
    camera = new PerspectiveCamera(22, 1, 0.1, 100);
    camera.position.z = CAM;
    addEventListener('resize', resize);
    resize();
    const gltf = await new Promise((done, fail) => new GLTFLoader().load('assets/butterfly/butterfly.glb?v=3', done, undefined, fail));
    const parts = [];
    gltf.scene.traverse((o) => { if (o.isMesh) parts.push(o); });
    flock.push(make(parts, { first: true, span: 36, pace: 1, turnDir: 1, x: 0, y: 0, vx: 70, vy: 50 }));
    flock.push(make(parts, { first: false, span: 33, pace: 1.1, turnDir: -1, x: 0, y: 0, vx: -60, vy: 70 }));
    if (/[?&]debug/.test(location.search)) window.flock = { list: flock, box, step: (dt) => { measure(); update(dt); }, draw };
    if (!onSite) return play();
    /* only animate while the product section is on screen */
    new IntersectionObserver(([e]) => (e.isIntersecting ? play() : stop())).observe(section);
  } catch (err) {
    const l = document.getElementById('loading');
    if (l) l.textContent = 'Could not load. Refresh to try again.';
    else if (onSite && canvas) canvas.remove();
  }
}

/* on the site, wait until the page has loaded and the products are close, so nothing else is slowed down */
function start() {
  if (!onSite) return load();
  if (!section || !window.IntersectionObserver || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const soon = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { soon.disconnect(); load(); }
  }, { rootMargin: '400px 0px' });
  soon.observe(section);
}
if (!onSite || document.readyState === 'complete') start();
else addEventListener('load', start);

const shadeButton = document.getElementById('shade');
if (shadeButton) shadeButton.addEventListener('click', () => {
  const d = document.body.classList.toggle('dark');
  shadeButton.textContent = d ? 'White background' : 'Black background';
});
