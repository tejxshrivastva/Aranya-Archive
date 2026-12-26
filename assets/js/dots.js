/* Second screen of the home page: a wide scatter of black dots gathers into a figure, holds, bursts
   apart again and gathers into the next one, one for each page link.
   The cursor blows through the dots like wind. Drag to turn the figure.
   The page link of the figure on screen is lit; pointing at another link calls up its figure.
   The dot files in assets/dots are made from 3D models by tools/make-dots.mjs. */
(function () {
  var hero = document.querySelector('.hero');
  var layer = document.getElementById('heroSecond');
  if (!hero || !layer) return;

  /* in the order of the page links */
  var SHAPES = ['botanicals', 'seeds', 'vessels', 'pedestals', 'care'];
  var FORM = 3.4, HOLD = 4.0, BREAK = 2.8, DRIFT = 1.4;   // seconds: gather, rest, burst, swirl
  var SWAY = 0.35;                                    // how far the figure turns to each side, radians
  var TALL = { vessels: 0.78, pedestals: 0.78 };      // the narrow ones are held shorter so they don't tower over the rest
  var TONE = { botanicals: 1 };                       // shade by the model's own colours, so leaves, trunk and pot separate
  var GUSTS = 16;                                     // how much of the cursor's path keeps blowing
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.matchMedia('(max-width: 820px)').matches;

  var canvas = document.createElement('canvas');
  canvas.className = 'hero__dots';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'A bonsai, a sprouting seed, a vase, a pillar and a watering can drawn in dots, changing from one to the next');
  var gl = canvas.getContext('webgl2', { antialias: true, premultipliedAlpha: true });
  if (!gl) return;
  layer.appendChild(canvas);

  var VERT = [
    '#version 300 es',
    'in vec3 aPos; in vec4 aNrm; in float aLum;',
    'uniform float uLoose, uYaw, uTime, uSpacing, uTone;',                                        // uLoose: 0 = the figure, 1 = spread out
    'uniform vec2 uRes, uCentre, uShift; uniform float uScale, uDpr; uniform bool uDepthPass;',
    'uniform vec3 uWind[' + GUSTS + ']; uniform vec2 uWindMove[' + GUSTS + ']; uniform float uReach, uPuff;',   // gusts: x y strength
    'out float vDark, vFade;',
    'float hash(uint n) {',                                                               // a random 0..1 of its own for every dot
    '  n = n * 747796405u + 2891336453u; n = ((n >> ((n >> 28u) + 4u)) ^ n) * 277803737u;',
    '  return float((n >> 22u) ^ n) / 4294967295.0;',
    '}',
    'void main() {',
    '  uint id = uint(gl_VertexID) * 4u; float h = hash(id), g = hash(id + 1u), j = hash(id + 2u);',
    '  float k = clamp(uLoose * 1.45 - h * 0.45, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k);',   // each dot comes and goes in its own time
    '  float c = cos(uYaw), s = sin(uYaw), tc = cos(0.14), ts = sin(0.14);',                // slight look from above
    '  mat3 turn = mat3(c, 0.0, -s,  0.0, 1.0, 0.0,  s, 0.0, c);',
    '  mat3 tip = mat3(1.0, 0.0, 0.0,  0.0, tc, ts,  0.0, -ts, tc);',
    '  vec3 n = tip * turn * normalize(aNrm.xyz + 1e-4);',
    '  vec3 p = tip * turn * (aPos * 1.5); p.xy += uShift;',
    '  float persp = 4.0 / (4.0 - p.z);',
    '  vec2 px = uCentre + vec2(p.x, -p.y) * uScale * persp;',
    // not formed: loose drifts over the whole screen, thick in places and thin in others
    '  vec2 home = vec2(hash(id + 3u), hash(id + 5u));',
    '  vec2 away = home * uRes * 1.08 - uRes * 0.04;',                                      // one in five: a thin dusting everywhere
    '  if (hash(id + 15u) > 0.22) {',                                                        // the rest gather loosely in a few places
    '    vec3 drifts[7] = vec3[7](vec3(0.14, 0.34, 0.13), vec3(0.33, 0.70, 0.19), vec3(0.50, 0.20, 0.09), vec3(0.66, 0.46, 0.24),',
    '                             vec3(0.87, 0.22, 0.11), vec3(0.85, 0.76, 0.16), vec3(0.09, 0.84, 0.08));',   // x, y, spread
    '    int c = int(hash(id + 17u) * 6.999);',
    '    float far = drifts[c].z * 0.7 * sqrt(-2.0 * log(max(home.x, 0.0005))), turn_ = home.y * 6.2831853 + uTime * 0.05;',
    '    vec2 wander = 0.045 * vec2(sin(uTime * 0.17 + float(c) * 2.3), cos(uTime * 0.13 + float(c) * 1.7));',
    '    away = (drifts[c].xy + wander) * uRes + far * uRes.y * vec2(cos(turn_) * 1.35, sin(turn_) * 0.8);',
    '  }',
    '  away += 0.05 * uRes.y * vec2(sin(away.y / uRes.y * 9.0 + uTime * 0.3), sin(away.x / uRes.y * 7.0 - uTime * 0.24));',   // soft folds, like smoke
    '  away += 16.0 * uDpr * vec2(sin(uTime * 0.42 + h * 40.0), cos(uTime * 0.36 + g * 40.0));',
    '  vec2 path = away - px;',
    '  px = mix(px, away, k) + vec2(-path.y, path.x) * sin(k * 3.14159265) * (j - 0.5) * 0.28;',   // they arrive on curved paths
    '  float z = -p.z * 0.4;',
    '  float light = max(dot(n, normalize(vec3(-0.55, 0.65, 0.55))), 0.0);',
    '  float rim = 1.0 - abs(n.z);',
    '  float dark = clamp(0.08 + (1.0 - light) * 0.5 + (1.0 - aLum) * 0.42 + rim * rim * rim * 0.55, 0.0, 1.0);',
    '  dark = mix(dark, clamp((1.0 - aLum) * 0.68 + (1.0 - light) * 0.2 + rim * rim * rim * 0.3, 0.0, 1.0), uTone);',
    '  vDark = dark; vFade = mix(1.0, hash(id + 9u) < 0.7 ? 0.85 : 0.0, k);',
    '  float gap = uSpacing * uScale * persp;',                                              // px between neighbouring dots
    '  float size = mix(max(gap * (mix(0.48, 0.26, uTone) + mix(0.98, 1.3, uTone) * dark) * (1.0 + p.z * 0.22), 1.0), uDpr * (1.3 + 1.8 * g), k);',
    '  if (n.z < -0.18) size *= smoothstep(0.0, 0.2, k);',                                    // inner walls and backs
    '  if (uDepthPass) { size = k < 0.02 ? gap * 2.3 : 0.0; z += 0.024; }',                   // hides the dots on the far side
    '  vec2 jitter = vec2(hash(id + 7u), hash(id + 11u)) * 2.0 - 1.0;',
    '  vec2 blow = vec2(0.0); float total = 0.0;',
    '  for (int i = 0; i < ' + GUSTS + '; i++) {',
    '    if (uWind[i].z < 0.002) continue;',
    '    vec2 d = px - uWind[i].xy; float w = uWind[i].z * exp(-dot(d, d) / (uReach * uReach));',
    '    blow += w * (normalize(d + 0.001) * uReach * 0.4 + jitter * uReach * 0.9 + uWindMove[i] * 0.45); total += w;',
    '  }',
    '  float light_ = hash(id + 13u); blow *= (0.2 + 1.3 * light_ * light_) / max(1.0, total);',
    '  blow += jitter * uPuff * uReach * 0.8 * (0.25 + hash(id + 19u));',
    '  float gust = length(blow) / uReach;',
    '  if (!uDepthPass) { px += blow; size *= 1.0 - 0.3 * min(gust, 1.0); vFade *= 1.0 - 0.3 * min(gust, 1.0); }',
    '  gl_PointSize = size;',
    '  gl_Position = vec4(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0, z, 1.0);',
    '  if (size < 0.05) gl_Position = vec4(2.0, 2.0, 0.0, 1.0);',
    '}'
  ].join('\n');
  var FRAG = [
    '#version 300 es',
    'precision mediump float;',
    'in float vDark, vFade; uniform bool uDepthPass; out vec4 colour;',
    'void main() {',
    '  float d = length(gl_PointCoord - 0.5) * 2.0;',
    '  if (d > 1.0) discard;',
    '  float a = 1.0 - smoothstep(0.65, 1.0, d);',
    '  colour = vec4(0.0, 0.0, 0.0, a * (0.6 + 0.4 * vDark) * vFade);',
    '}'
  ].join('\n');

  function shader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    return s;
  }
  var program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(program)); return; }
  gl.useProgram(program);
  var U = {}, A = {};
  ['uLoose', 'uYaw', 'uTime', 'uSpacing', 'uTone', 'uRes', 'uCentre', 'uShift', 'uScale', 'uDpr', 'uWind', 'uWindMove', 'uReach', 'uPuff', 'uDepthPass']
    .forEach(function (k) { U[k] = gl.getUniformLocation(program, k); });
  ['aPos', 'aNrm', 'aLum'].forEach(function (k) {
    A[k] = gl.getAttribLocation(program, k);
    gl.enableVertexAttribArray(A[k]);
  });
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.ONE);       // black ink that builds up, never past solid

  /* ---------- dot files ---------- */
  var shapes = [];
  function load(i) {
    if (i >= SHAPES.length) return;
    fetch('assets/dots/' + SHAPES[i] + '.bin?v=3')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(function (data) {
        var buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        var step = small ? 2 : 1;                     // phones draw every other dot
        var count = Math.floor((data.byteLength - 10) / 10 / step);
        var shape = { name: SHAPES[i], buffer: buffer, step: step, count: count,
                      spacing: new DataView(data).getFloat32(0, true) * (small ? 1.35 : 1) };
        measure(shape, new DataView(data));
        shapes.push(shape);
        start();
      })
      .catch(function (e) { console.warn('dots: ' + SHAPES[i], e); })
      .then(function () { load(i + 1); });
  }

  /* the room a figure takes on screen while it sways, so each one can fill the same box */
  function measure(shape, view) {
    var minX = 9, maxX = -9, minY = 9, maxY = -9, tc = Math.cos(0.14), ts = Math.sin(0.14);
    [-SWAY, 0, SWAY].forEach(function (yaw) {
      var c = Math.cos(yaw), s = Math.sin(yaw);
      for (var i = 0; i < shape.count; i += 3) {
        var o = 10 + i * shape.step * 10, k = 1.5 / 32767;
        var x = view.getInt16(o, true) * k, y = view.getInt16(o + 2, true) * k, z = view.getInt16(o + 4, true) * k;
        var x1 = c * x + s * z, z1 = c * z - s * x;
        var persp = 4 / (4 - (ts * y + tc * z1));
        var px = x1 * persp, py = (tc * y - ts * z1) * persp;
        if (px < minX) minX = px; if (px > maxX) maxX = px;
        if (py < minY) minY = py; if (py > maxY) maxY = py;
      }
    });
    shape.shift = [-(minX + maxX) / 2, -(minY + maxY) / 2];
    shape.size = [maxX - minX, maxY - minY];
  }

  function point(shape) {
    gl.bindBuffer(gl.ARRAY_BUFFER, shape.buffer);
    var stride = 10 * shape.step;
    gl.vertexAttribPointer(A.aPos, 3, gl.SHORT, true, stride, 10);
    gl.vertexAttribPointer(A.aNrm, 3, gl.BYTE, true, stride, 16);
    gl.vertexAttribPointer(A.aLum, 1, gl.UNSIGNED_BYTE, true, stride, 19);
  }

  /* ---------- where it stands: exactly where the plant stands on the first screen ----------
     Centre (x from the left, y from the bottom) and half width / height, all in page widths,
     measured off the plant drawn by hero3d.js. */
  var PLACE = small ? { x: 0.603, y: 0.747, halfW: 0.365, halfH: 0.429 }
                    : { x: 0.667, y: 0.271, halfW: 0.204, halfH: 0.233 };
  var box = { w: 0, h: 0, x: 0, y: 0, halfW: 0, halfH: 0, gust: 0, dpr: 1 };
  function layout() {
    var w = hero.clientWidth, h = hero.clientHeight;
    box.dpr = Math.min(window.devicePixelRatio || 1, 2);
    box.w = w; box.h = h;
    box.x = w * PLACE.x; box.y = h - w * PLACE.y;
    box.halfW = w * PLACE.halfW; box.halfH = w * PLACE.halfH;
    box.gust = Math.min(box.halfH, box.halfW * 1.05);
    canvas.width = Math.round(w * box.dpr); canvas.height = Math.round(h * box.dpr);
  }

  /* ---------- wind: the cursor, and the path it just took, push the dots ---------- */
  var cursor = { x: 0, y: 0, vx: 0, vy: 0, on: false, strength: 0 };
  var trail = [];
  var wind = new Float32Array(GUSTS * 3), windMove = new Float32Array(GUSTS * 2);
  function reach() { return box.gust * 0.22; }
  hero.addEventListener('pointermove', function (e) {
    var r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (cursor.on) {
      cursor.vx += ((x - cursor.x) * 2.6 - cursor.vx) * 0.5;
      cursor.vy += ((y - cursor.y) * 2.6 - cursor.vy) * 0.5;
    }
    cursor.x = x; cursor.y = y; cursor.on = true;
    var last = trail[0];
    if (!last || Math.hypot(x - last.x, y - last.y) > reach() * 0.45) {
      var fast = Math.hypot(cursor.vx, cursor.vy), most = reach() * 1.6, cut = fast > most ? most / fast : 1;
      trail.unshift({ x: x, y: y, vx: cursor.vx * cut, vy: cursor.vy * cut, age: 0 });
      trail.length = Math.min(trail.length, GUSTS - 1);
    }
  });
  ['pointerleave', 'pointercancel'].forEach(function (k) { hero.addEventListener(k, function () { cursor.on = false; }); });
  function blow(dt) {
    cursor.strength += ((cursor.on && !still ? 1 : 0) - cursor.strength) * Math.min(1, dt * 5);
    cursor.vx *= 0.9; cursor.vy *= 0.9;
    wind.fill(0); windMove.fill(0);
    wind.set([cursor.x * box.dpr, cursor.y * box.dpr, cursor.strength], 0);
    trail.forEach(function (g, i) {
      g.age += dt;
      var s = still ? 0 : Math.min(1, 0.4 + g.age / 0.15) * Math.exp(-g.age / 0.7);
      wind.set([g.x * box.dpr, g.y * box.dpr, s], (i + 1) * 3);
      var drift = 1 + g.age * 1.2;                     // a gust keeps carrying its dots a little further
      windMove.set([g.vx * drift * box.dpr, g.vy * drift * box.dpr], (i + 1) * 2);
    });
    while (trail.length && trail[trail.length - 1].age > 2.6) trail.pop();
  }

  /* ---------- drag to turn ---------- */
  var spin = 0, velocity = 0, held = false, lastX = 0;
  canvas.addEventListener('pointerdown', function (e) {
    if (Math.abs(e.offsetX - box.x) > box.halfW * 1.1 || Math.abs(e.offsetY - box.y) > box.halfH * 1.1) return;
    held = true; lastX = e.clientX; velocity = 0;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!held) return;
    velocity = (e.clientX - lastX) * 0.008; spin += velocity; lastX = e.clientX;
  });
  ['pointerup', 'pointercancel'].forEach(function (k) { canvas.addEventListener(k, function () { held = false; }); });

  /* ---------- the name reel ----------
     Once a figure has gathered, the big name drops out of its own letter height and the figure's section
     takes its place; while the dots are spread it swaps back. */
  var reel = [], shownWord = 0, there = 0, svg = hero.querySelector('.hero__title svg');
  function part(tag, attrs) {
    var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }
  function buildReel() {
    var name = svg && svg.querySelector('text'), dot = svg && svg.querySelector('rect');
    if (!name || !dot || reel.length) return;
    // where the square dot sits against its dotless i, taken from the name itself
    var dotX = +dot.getAttribute('x') - name.getStartPositionOfChar(name.textContent.indexOf('\u0131')).x;
    var first = part('g', { 'class': 'reel__word is-on' });
    first.appendChild(name); first.appendChild(dot); svg.appendChild(first);
    reel.push(first);
    SHAPES.forEach(function (shape) {
      var word = shape.charAt(0).toUpperCase() + shape.slice(1).replace('i', '\u0131');
      var group = part('g', { 'class': 'reel__word' }), text = part('text', { x: 0, y: 114 });
      text.textContent = word; group.appendChild(text); svg.appendChild(group);
      var at = word.indexOf('\u0131');
      if (at >= 0) {
        var mark = dot.cloneNode();
        mark.setAttribute('x', (text.getStartPositionOfChar(at).x + dotX).toFixed(1));
        group.appendChild(mark);
      }
      reel.push(group);
    });
    svg.classList.add('has-reel');
  }
  function title(n) {                                   // 0 = Aranya Archive, then the sections in order
    if (!reel.length || n === shownWord) return;
    var next = reel[n], prev = reel[shownWord];
    next.classList.add('is-still'); next.classList.remove('is-out');     // back above the slot, unseen
    next.getBoundingClientRect();
    next.classList.remove('is-still'); next.classList.add('is-on');
    prev.classList.remove('is-on'); prev.classList.add('is-out');
    svg.classList.toggle('is-swapped', n !== 0);      // the slot ends at the line the letters stand on
    shownWord = n;
  }

  /* ---------- play ---------- */
  var index = 0, mode = 'form', scatter = 1, timer = 0, speed = 1, wanted = null, age = 0, previous = 0, running = false;
  var links = hero.querySelectorAll('.hero__menu a');   // same order as SHAPES
  function showing() { return layer.style.visibility === 'visible' && !document.hidden && hero.style.opacity !== '0'; }
  function smooth(t) { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); }
  function light(name) {                               // the figure's page link stands out, the others step back
    var on = !!name && parseFloat(layer.style.opacity) > 0.5;
    hero.classList.toggle('dots-on', on);
    for (var i = 0; i < links.length; i++) links[i].classList.toggle('is-on', SHAPES[i] === name);
  }
  function step(dt) {
    var target = -1;
    for (var i = 0; i < shapes.length; i++) if (shapes[i].name === wanted) target = i;
    if (target >= 0 && target !== index && mode !== 'drift') { if (mode !== 'break') mode = 'break'; speed = 3; }
    if (target === index && (mode === 'break' || mode === 'drift')) { mode = 'form'; speed = 3; }

    if (mode === 'form') {
      scatter -= dt * speed / FORM;
      if (scatter <= 0) { scatter = 0; mode = 'hold'; timer = 0; speed = 1; }
    } else if (mode === 'hold') {
      if (there > 0.5) timer += dt;                    // the first figure waits until you have arrived
      if (timer >= HOLD && target < 0) mode = 'break';
    } else if (mode === 'break') {
      scatter += dt * speed / BREAK;
      if (scatter >= 1) { scatter = 1; mode = 'drift'; timer = 0; }
    } else {
      timer += dt * speed * speed;                     // the change happens while the dots are spread
      if (timer >= DRIFT) { index = target >= 0 ? target : (index + 1) % shapes.length; mode = 'form'; }
    }
  }
  function frame(now) {
    if (!showing()) { running = false; light(null); title(0); return; }
    var dt = Math.min(0.1, (now - previous) / 1000 || 0);
    previous = now;
    if (!held) { spin += velocity; velocity *= 0.92; spin *= 0.985; step(dt); }

    var shape = shapes[index % shapes.length];
    canvas.dataset.shape = shape.name;
    light(shape.name);
    there = parseFloat(layer.style.opacity) > 0.98 ? there + dt : 0;
    var formed = mode === 'hold' || (mode === 'form' && scatter < 0.5) || (mode === 'break' && scatter < 0.3);
    title(there > 0.5 && formed ? SHAPES.indexOf(shape.name) + 1 : 0);
    var loose = still ? 0 : smooth(scatter);
    age += dt;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    point(shape);
    gl.uniform1f(U.uLoose, loose);
    gl.uniform1f(U.uTime, now / 1000);
    gl.uniform1f(U.uYaw, spin + (still ? 0 : Math.sin(now / 1000 * 0.3) * SWAY));
    gl.uniform1f(U.uSpacing, shape.spacing);
    gl.uniform1f(U.uTone, TONE[shape.name] || 0);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform2f(U.uCentre, box.x * box.dpr, box.y * box.dpr);
    var fit = Math.min(2 * box.halfW / shape.size[0], 2 * box.halfH * (TALL[shape.name] || 1) / shape.size[1]);   // screen px per model unit
    gl.uniform2f(U.uShift, shape.shift[0], shape.shift[1]);
    gl.uniform1f(U.uScale, fit * box.dpr);
    blow(dt);
    gl.uniform3fv(U.uWind, wind);
    gl.uniform2fv(U.uWindMove, windMove);
    gl.uniform1f(U.uReach, reach() * box.dpr);
    gl.uniform1f(U.uPuff, still ? 0 : 1 - smooth(age / 1.8));
    gl.uniform1f(U.uDpr, box.dpr);

    gl.colorMask(false, false, false, false); gl.depthMask(true); gl.disable(gl.BLEND);
    gl.uniform1i(U.uDepthPass, 1);
    gl.drawArrays(gl.POINTS, 0, shape.count);
    gl.colorMask(true, true, true, true); gl.depthMask(false); gl.enable(gl.BLEND);
    gl.uniform1i(U.uDepthPass, 0);
    gl.drawArrays(gl.POINTS, 0, shape.count);
    gl.depthMask(true);

    requestAnimationFrame(frame);
  }
  function start() {
    if (running || !shapes.length || !showing()) return;
    running = true; previous = performance.now();
    requestAnimationFrame(frame);
  }

  /* the second screen fades in as you scroll; start again with the first shape every time it does */
  var was = false;
  new MutationObserver(function () {
    var is = showing();
    if (is && !was) { index = 0; mode = 'form'; scatter = 0; age = 0; speed = 1; wanted = null; spin = 0; velocity = 0; there = 0; }
    was = is;
    if (is) start(); else { light(null); title(0); }
  }).observe(layer, { attributes: true, attributeFilter: ['style'] });
  Array.prototype.forEach.call(links, function (link, i) {
    link.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') wanted = SHAPES[i]; });
    link.addEventListener('pointerleave', function () { wanted = null; });
  });
  document.addEventListener('visibilitychange', start);
  window.addEventListener('scroll', start, { passive: true });
  window.addEventListener('resize', function () { layout(); start(); });

  function begin() { layout(); load(0); (document.fonts ? document.fonts.ready : Promise.resolve()).then(buildReel); }
  if (document.readyState === 'complete') begin(); else window.addEventListener('load', begin);
})();
