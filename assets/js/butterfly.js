/* The monarch: assets/butterfly/butterfly.glb (made by tools/make-butterfly.py) flying like one.
   It beats in bouts and glides between them, bounces with each stroke, banks into turns and, at rest,
   slowly opens and closes its wings. Each wing is bent point by point: tips trail the root, hind wings
   follow the fore wings, and the wing twists as it meets the air. */
import { WebGLRenderer, Scene, PerspectiveCamera, Group, GLTFLoader } from '../vendor/three-plant.min.js';

const canvas = document.getElementById('butterfly');
const SPAN = 46;                  // wingspan on screen in px: the width of the heart button
const MODEL_SPAN = 1.9, HINGE = 0.055;
const UP = 1.36, DOWN = -0.52;    // wing angles (radians) at the top and bottom of a stroke
const GLIDE = 0.36, DOWNSTROKE = 0.45;

const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 3));
const scene = new Scene();
const camera = new PerspectiveCamera(22, 1, 0.1, 100);
camera.position.z = 15;

/* place on screen > flight plane (tipped away from us) > heading > the model turned to lie in it */
const root = new Group(), plane = new Group(), yaw = new Group(), align = new Group(), body = new Group();
plane.rotation.x = -0.82;
align.rotation.order = 'ZYX';
align.rotation.set(Math.PI / 2, 0, Math.PI);
root.add(plane); plane.add(yaw); yaw.add(align); align.add(body); scene.add(root);

let W = 1, H = 1, unit = 1, zoom = 1;      // unit: world units per screen px
function resize() {
  W = window.innerWidth; H = window.innerHeight;
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  unit = 2 * camera.position.z * Math.tan(camera.fov * Math.PI / 360) / H;
}
addEventListener('resize', resize);
resize();

const rand = (a, b) => a + Math.random() * (b - a);
const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);
const near = (k, dt) => 1 - Math.exp(-k * dt);
function stroke(p) {
  p -= Math.floor(p);
  return p < DOWNSTROKE ? UP + (DOWN - UP) * ease(p / DOWNSTROKE)
    : DOWN + (UP - DOWN) * ease((p - DOWNSTROKE) / (1 - DOWNSTROKE));
}

const wings = [];
new GLTFLoader().load('assets/butterfly/butterfly.glb?v=2', (gltf) => {
  const meshes = [];
  gltf.scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
  meshes.forEach((m) => {
    m.frustumCulled = false;
    body.add(m);
    if (m.name.indexOf('wing') !== 0) return;
    const pos = m.geometry.attributes.position;
    const rest = Float32Array.from(pos.array);
    const side = m.name.indexOf('left') > -1 ? -1 : 1;
    let y0 = 0, n = 0, far = 0, fy = 0;
    for (let i = 0; i < rest.length; i += 3) {
      const r = Math.abs(rest[i]) - HINGE;
      if (r < 0.04) { y0 += rest[i + 1]; n++; }
      if (r > far) { far = r; fy = rest[i + 1]; }
    }
    y0 /= n || 1;
    const held = Math.atan2(fy - y0, far);          // the angle the model holds its wings at
    const pts = [];
    for (let i = 0; i < rest.length; i += 3) {
      const r = Math.max(0, Math.abs(rest[i]) - HINGE), h = rest[i + 1] - y0, z = rest[i + 2];
      const hind = Math.max(0, Math.min(1, -z / 0.3));
      pts.push({ d: Math.hypot(r, h), a: r ? Math.atan2(h, r) - held : Math.atan2(h, 1e-6),
                 lag: 0.17 * r + 0.045 * hind, twist: 0.055 * Math.max(-1, Math.min(1, z / 0.4)) * r });
    }
    wings.push({ mesh: m, pos, pts, side, y0 });
  });
  canvas.classList.add('is-ready');
  requestAnimationFrame(frame);
}, undefined, () => { const l = document.getElementById('loading'); if (l) l.textContent = 'Could not load. Refresh to try again.'; });

let t = 0, last = null, beat = 0, resting = false;
let bout = 2.5, gliding = 0, glide = 0;                     // seconds left in this bout; 0..1 glide
let settled = 0;                                             // 0 flying .. 1 perched
const at = { x: 0, y: 0 }, vel = { x: 40, y: 30 }, goal = { x: 180, y: 90 };   // px from the centre
let heading = 0, bank = 0, goalT = 3;

function newGoal() {
  const mx = Math.max(60, W / 2 - 70), my = Math.max(60, H / 2 - 120);
  let x, y, tries = 0;
  do { x = rand(-mx, mx); y = rand(-my, my); } while (Math.hypot(x - at.x, y - at.y) < Math.min(W, H) * 0.3 && ++tries < 12);
  goal.x = x; goal.y = y; goalT = rand(2.2, 4.8);
}

function frame(now) {
  const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000);
  last = now; t += dt;
  const span = SPAN * zoom;
  const k = Math.sqrt(zoom);                                  // a bigger view moves a bit faster

  /* bouts of beating, then a short glide */
  bout -= dt;
  if (bout <= 0) {
    gliding = gliding ? 0 : 1;
    bout = gliding ? rand(0.35, 1.1) : rand(1.6, 3.8);
  }
  glide += ((resting ? 0 : gliding) - glide) * near(6, dt);

  /* steering: a pull towards the next spot, with momentum, so every path is a curve */
  goalT -= dt;
  let gx = goal.x, gy = goal.y;
  if (resting) { gx = 0; gy = -Math.min(120, H * 0.14); }
  else if (goalT <= 0 || Math.hypot(gx - at.x, gy - at.y) < 50) newGoal();
  const dx = gx - at.x, dy = gy - at.y, dist = Math.hypot(dx, dy) || 1;
  const speed = (resting ? Math.min(90, dist * 1.4) : 105 + 35 * Math.sin(t * 0.53)) * k;
  const wx = dx / dist * speed, wy = dy / dist * speed;
  vel.x += (wx - vel.x) * near(resting ? 2 : 0.9, dt);
  vel.y += (wy - vel.y) * near(resting ? 2 : 0.9, dt);
  at.x += vel.x * dt;
  at.y += vel.y * dt - glide * 14 * k * dt;                    // it sinks a little while gliding
  settled += ((resting && dist < 6 ? 1 : 0) - settled) * near(resting ? 2.2 : 5, dt);

  const rate = 2.55 + 0.35 * Math.sin(t * 0.9) + 0.15 * Math.sin(t * 2.3);
  beat += dt * rate * (1 - 0.9 * glide) * (1 - settled);

  /* at rest: wings fold up, pause, and ease open again */
  const b = (t % 4.6) / 4.6;
  const open = b < 0.35 ? ease(b / 0.35) : b < 0.6 ? 1 : b < 0.95 ? 1 - ease((b - 0.6) / 0.35) : 0;
  const perch = 1.45 - 1.33 * open;

  const air = 1 - settled;
  wings.forEach((w) => {
    const arr = w.pos.array;
    for (let i = 0, j = 0; i < arr.length; i += 3, j++) {
      const q = w.pts[j];
      let flap = stroke(beat - q.lag);
      const turn = (stroke(beat - q.lag + 0.015) - stroke(beat - q.lag - 0.015)) / (0.03 * (UP - DOWN));
      flap += q.twist * turn * (1 - glide);
      flap += (GLIDE + 0.03 * Math.sin(t * 9 + q.lag * 40) - flap) * glide;
      const a = q.a + flap * air + perch * settled;
      arr[i] = w.side * (HINGE + q.d * Math.cos(a));
      arr[i + 1] = w.y0 + q.d * Math.sin(a);
    }
    w.pos.needsUpdate = true;
  });
  const th = (stroke(beat) * (1 - glide) + GLIDE * glide) * air + perch * settled;
  const shade = 0.84 + 0.16 * Math.max(0, Math.cos(th - 0.25));
  wings.forEach((w) => w.mesh.material.color.setScalar(shade));

  /* the body: up as the wings push down, nose dipping and lifting, never quite level */
  const bounce = (0.42 - stroke(beat + 0.06)) * 0.2 * span * (1 - glide) * air;
  const drift = (Math.sin(t * 2.1) * 0.22 + Math.sin(t * 3.7 + 1) * 0.1) * span * air;
  const depth = 1 + (0.14 * Math.sin(t * 0.41) + 0.05 * Math.sin(t * 1.3)) * air;
  root.position.set((at.x + Math.sin(t * 1.7) * 0.12 * span * air) * unit, (at.y + bounce + drift) * unit, 0);
  root.scale.setScalar(span * unit / MODEL_SPAN * depth);

  const want = settled > 0.5 || (resting && dist < 50) ? 0 : Math.atan2(vel.y, vel.x) - Math.PI / 2;
  let turn = Math.atan2(Math.sin(want - heading), Math.cos(want - heading));
  heading += turn * near(2.6, dt);
  bank += (Math.max(-0.55, Math.min(0.55, -turn * 0.7)) * air - bank) * near(3, dt);
  yaw.rotation.set(0.16 * Math.sin(t * 0.8) * air, bank, heading + 0.07 * Math.sin(t * 5.1) * air);
  body.rotation.x = 0.17 * Math.sin((beat + 0.2) * Math.PI * 2) * (1 - glide) * air;

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

const on = (id, fn) => { const b = document.getElementById(id); if (b) b.addEventListener('click', () => fn(b)); };
on('rest', (b) => { resting = !resting; if (!resting) newGoal(); b.textContent = resting ? 'Let it fly' : 'Let it rest'; });
on('zoom', (b) => { zoom = zoom === 1 ? 5 : 1; b.textContent = zoom === 1 ? 'Close-up' : 'Real size'; });
on('shade', (b) => { const d = document.body.classList.toggle('dark'); b.textContent = d ? 'White background' : 'Black background'; });
