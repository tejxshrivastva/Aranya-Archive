/* The monarch: assets/butterfly/butterfly.glb (made by tools/make-butterfly.py) flapping and wandering.
   Wings are bent point by point each frame: quick downstroke, softer upstroke, tips trailing the root,
   hind wings a touch behind the fore wings, and a short glide now and then. */
import { WebGLRenderer, Scene, PerspectiveCamera, Group, GLTFLoader } from '../vendor/three-plant.min.js';

const canvas = document.getElementById('butterfly');
const HINGE = 0.055;                       // model units: where the wing leaves the body
const UP = 1.2, DOWN = -0.55, GLIDE = 0.3; // wing angles (radians)
const DOWNSTROKE = 0.43;                   // share of each beat spent going down

const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
const scene = new Scene();
const camera = new PerspectiveCamera(28, 1, 0.1, 100);
camera.position.z = 12;

/* screen position > flight plane (tipped away from us) > heading > the model turned to lie in it */
const root = new Group(), plane = new Group(), yaw = new Group(), align = new Group(), body = new Group();
plane.rotation.x = -0.8;
align.rotation.order = 'ZYX';
align.rotation.set(Math.PI / 2, 0, Math.PI);
root.add(plane); plane.add(yaw); yaw.add(align); align.add(body); scene.add(root);

let viewW = 1, viewH = 1, size = 1;
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  viewH = 2 * camera.position.z * Math.tan(camera.fov * Math.PI / 360);
  viewW = viewH * camera.aspect;
  size = Math.min(340, w * 0.5) / w * viewW / 1.9;     // wingspan on screen: up to 340px
}
addEventListener('resize', resize);
resize();

/* wing angle at point p (0..1) of a beat */
const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);
function stroke(p) {
  p -= Math.floor(p);
  return p < DOWNSTROKE ? UP + (DOWN - UP) * ease(p / DOWNSTROKE)
    : DOWN + (UP - DOWN) * ease((p - DOWNSTROKE) / (1 - DOWNSTROKE));
}

const wings = [];
new GLTFLoader().load('assets/butterfly/butterfly.glb', (gltf) => {
  const meshes = [];
  gltf.scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
  meshes.forEach((m) => {
    m.frustumCulled = false;
    body.add(m);
    if (m.name.indexOf('wing') !== 0) return;
    const pos = m.geometry.attributes.position;
    const rest = Float32Array.from(pos.array);
    const side = m.name.indexOf('left') > -1 ? -1 : 1;
    /* the height where this wing leaves the body, and the angle the model holds it at */
    let y0 = 0, n = 0, far = 0, fy = 0;
    for (let i = 0; i < rest.length; i += 3) {
      const r = Math.abs(rest[i]) - HINGE;
      if (r < 0.03) { y0 += rest[i + 1]; n++; }
      if (r > far) { far = r; fy = rest[i + 1]; }
    }
    y0 /= n || 1;
    const held = Math.atan2(fy - y0, far);
    const pts = [];
    for (let i = 0; i < rest.length; i += 3) {
      const r = Math.max(0, Math.abs(rest[i]) - HINGE), h = rest[i + 1] - y0;
      pts.push({ d: Math.hypot(r, h), a: Math.atan2(h, r || 1e-6) - (r ? held : 0),
                 lag: 0.13 * r + Math.max(0, Math.min(1, -rest[i + 2] / 0.3)) * 0.035 });
    }
    wings.push({ mesh: m, pos, pts, side, y0 });
  });
  canvas.classList.add('is-ready');
});

let beat = 0, last = null, t = 0, glideAt = 4, glide = 0, stay = false;
const at = { x: 0, y: 0 };
let heading = 0;

function frame(now) {
  const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000);
  last = now; t += dt;

  /* glide now and then */
  if (t > glideAt) { if (t > glideAt + 0.7) glideAt = t + 3.5 + Math.random() * 4; }
  const gliding = t > glideAt ? 1 : 0;
  glide += (gliding - glide) * Math.min(1, dt * 9);
  beat += dt * (2.9 + 0.5 * Math.sin(t * 0.7)) * (1 - 0.85 * glide);

  wings.forEach((w) => {
    const arr = w.pos.array;
    for (let i = 0, k = 0; i < arr.length; i += 3, k++) {
      const q = w.pts[k];
      const flap = stroke(beat - q.lag);
      const a = q.a + flap + (GLIDE - flap) * glide;
      arr[i] = w.side * (HINGE + q.d * Math.cos(a));
      arr[i + 1] = w.y0 + q.d * Math.sin(a);
    }
    w.pos.needsUpdate = true;
    /* a little light and shade as the wing turns */
    const th = stroke(beat) * (1 - glide) + GLIDE * glide;
    w.mesh.material.color.setScalar(0.86 + 0.14 * Math.cos(th - 0.2));
  });

  /* where to fly: a slow wandering loop, or hovering in the middle */
  const tx = stay ? 0 : (Math.sin(t * 0.31) * 0.34 + Math.sin(t * 0.73 + 1) * 0.08) * viewW;
  const ty = stay ? 0 : (Math.sin(t * 0.47 + 2) * 0.24 + Math.sin(t * 1.1) * 0.05) * viewH;
  const px = at.x, py = at.y;
  at.x += (tx - at.x) * Math.min(1, dt * 1.6);
  at.y += (ty - at.y) * Math.min(1, dt * 1.6);
  const th = stroke(beat) * (1 - glide) + GLIDE * glide;
  const lift = (0.32 - th) * 0.09 * size;                       // the body rises as the wings push down
  root.position.set(at.x, at.y + lift - glide * 0.05, 0);
  root.scale.setScalar(size);
  const vx = at.x - px, vy = at.y - py;
  const want = (!stay && Math.hypot(vx, vy) > 1e-4) ? Math.atan2(vy, vx) - Math.PI / 2 : 0;
  let turn = want - heading;
  turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  heading += turn * Math.min(1, dt * 2.2);
  yaw.rotation.z = heading;
  yaw.rotation.y = -turn * 0.25;                                // bank into the turn
  body.rotation.x = 0.07 * Math.sin(beat * Math.PI * 2 + 1);    // nod with each beat

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

const on = (id, fn) => { const b = document.getElementById(id); if (b) b.addEventListener('click', () => fn(b)); };
on('stay', (b) => { stay = !stay; b.textContent = stay ? 'Let it fly' : 'Keep it still'; });
on('shade', (b) => { const d = document.body.classList.toggle('dark'); b.textContent = d ? 'White background' : 'Black background'; });
