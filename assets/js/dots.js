/* Second screen of the home page: a loose swirl of black dots gathers into a figure, holds, bursts
   back into the swirl and gathers into the next one, one for each page link. Drag it to turn it.
   The dot files in assets/dots are made from 3D models by tools/make-dots.mjs. */
(function () {
  var hero = document.querySelector('.hero');
  var layer = document.getElementById('heroSecond');
  if (!hero || !layer) return;

  /* in the order of the page links; a shape without its file is simply left out */
  var SHAPES = ['botanicals', 'seeds', 'vessels', 'pedestals', 'care'].slice(0, 4);
  var FORM = 1.6, HOLD = 3.0, BREAK = 1.1, DRIFT = 0.7;   // seconds: gather, rest, burst, swirl
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.matchMedia('(max-width: 820px)').matches;

  var canvas = document.createElement('canvas');
  canvas.className = 'hero__dots';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'A bonsai, a sprouting seed, a vase and a pillar drawn in dots, changing from one to the next');
  var gl = canvas.getContext('webgl2', { antialias: true, premultipliedAlpha: true });
  if (!gl) return;
  layer.appendChild(canvas);

  var VERT = [
    '#version 300 es',
    'in vec3 aPos; in vec4 aNrm; in float aLum;',
    'uniform float uLoose, uYaw, uTime, uSpacing;',                                        // uLoose: 0 = the figure, 1 = the swirl
    'uniform vec2 uRes, uCentre; uniform float uScale, uDpr; uniform bool uDepthPass;',
    'out float vDark, vFade;',
    'float hash(uint n) {',                                                               // a random 0..1 of its own for every dot
    '  n = n * 747796405u + 2891336453u; n = ((n >> ((n >> 28u) + 4u)) ^ n) * 277803737u;',
    '  return float((n >> 22u) ^ n) / 4294967295.0;',
    '}',
    'void main() {',
    '  uint id = uint(gl_VertexID) * 4u; float h = hash(id), g = hash(id + 1u), j = hash(id + 2u);',
    '  float k = clamp(uLoose * 1.45 - h * 0.45, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k);',   // each dot comes and goes in its own time
    // the swirl: every dot circles the middle at its own pace and wobbles on the way
    '  float up = g * 2.0 - 1.0, around = j * 6.2831853 + uTime * (0.5 + h * 1.3);',
    '  float out_ = pow(hash(id + 3u), 0.28) * sqrt(1.0 - up * up * 0.8);',
    '  vec3 loose = vec3(cos(around) * out_ * 1.25, up * 0.95, sin(around) * out_ * 0.8);',
    '  loose += 0.24 * vec3(sin(uTime * 2.1 + h * 40.0 + up * 5.0), sin(uTime * 1.7 + g * 40.0 + around), cos(uTime * 1.9 + j * 40.0));',
    '  float c = cos(uYaw), s = sin(uYaw), tc = cos(0.14), ts = sin(0.14);',                // slight look from above
    '  mat3 turn = mat3(c, 0.0, -s,  0.0, 1.0, 0.0,  s, 0.0, c);',
    '  mat3 tip = mat3(1.0, 0.0, 0.0,  0.0, tc, ts,  0.0, -ts, tc);',
    '  vec3 n = tip * turn * normalize(aNrm.xyz + 1e-4);',
    '  vec3 p = mix(tip * turn * (aPos * 1.5), loose, k);',
    '  p += sin(k * 3.14159265) * 0.3 * vec3(sin(h * 30.0), cos(g * 30.0), sin(j * 30.0));',  // scatter on the way
    '  float persp = 4.0 / (4.0 - p.z);',
    '  vec2 px = uCentre + vec2(p.x, -p.y) * uScale * persp;',
    '  float z = -p.z * 0.4;',
    '  float light = max(dot(n, normalize(vec3(-0.55, 0.65, 0.55))), 0.0);',
    '  float rim = 1.0 - abs(n.z);',
    '  float dark = clamp(0.08 + (1.0 - light) * 0.5 + (1.0 - aLum) * 0.42 + rim * rim * rim * 0.55, 0.0, 1.0);',
    '  vDark = dark; vFade = mix(1.0, 0.8, k);',
    '  float gap = uSpacing * uScale * persp;',                                              // px between neighbouring dots
    '  float size = mix(max(gap * (0.42 + 0.95 * dark), 1.0), uDpr * (0.8 + 1.1 * g), k);',
    '  if (n.z < -0.18) size *= smoothstep(0.0, 0.2, k);',                                    // inner walls and backs
    '  if (uDepthPass) { size = k < 0.02 ? gap * 2.3 : 0.0; z += 0.018; }',                   // hides the dots on the far side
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
  ['uLoose', 'uYaw', 'uTime', 'uSpacing', 'uRes', 'uCentre', 'uScale', 'uDpr', 'uDepthPass']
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
    fetch('assets/dots/' + SHAPES[i] + '.bin?v=2')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(function (data) {
        var buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        var step = small ? 2 : 1;                     // phones draw every other dot
        shapes.push({ name: SHAPES[i], buffer: buffer, step: step, count: Math.floor((data.byteLength - 10) / 10 / step),
                      spacing: new DataView(data).getFloat32(0, true) * (small ? 1.35 : 1) });
        start();
      })
      .catch(function (e) { console.warn('dots: ' + SHAPES[i], e); })
      .then(function () { load(i + 1); });
  }

  function point(shape) {
    gl.bindBuffer(gl.ARRAY_BUFFER, shape.buffer);
    var stride = 10 * shape.step;
    gl.vertexAttribPointer(A.aPos, 3, gl.SHORT, true, stride, 10);
    gl.vertexAttribPointer(A.aNrm, 3, gl.BYTE, true, stride, 16);
    gl.vertexAttribPointer(A.aLum, 1, gl.UNSIGNED_BYTE, true, stride, 19);
  }

  /* ---------- where it stands: the spot the story and the plant fill on the first screen ---------- */
  var box = { w: 0, h: 0, x: 0, y: 0, r: 0, dpr: 1 };
  function layout() {
    var w = hero.clientWidth, h = hero.clientHeight;
    var content = hero.querySelector('.hero__content'), menu = hero.querySelector('.hero__menu');
    var gutter = menu.offsetLeft;
    var top = small ? menu.offsetTop + menu.offsetHeight : gutter;
    var bottom = content.offsetTop - gutter;
    box.dpr = Math.min(window.devicePixelRatio || 1, 2);
    box.w = w; box.h = h;
    box.x = w * (small ? 0.5 : 0.605);      // the middle of the story's column
    box.y = (top + bottom) / 2;
    box.r = Math.max(60, Math.min((bottom - top) / 2, w * (small ? 0.42 : 0.3))) * 0.9;
    canvas.width = Math.round(w * box.dpr); canvas.height = Math.round(h * box.dpr);
  }

  /* ---------- drag to turn ---------- */
  var spin = 0, velocity = 0, held = false, lastX = 0;
  canvas.addEventListener('pointerdown', function (e) {
    if (Math.hypot(e.offsetX - box.x, e.offsetY - box.y) > box.r * 1.15) return;
    held = true; lastX = e.clientX; velocity = 0;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!held) return;
    velocity = (e.clientX - lastX) * 0.008; spin += velocity; lastX = e.clientX;
  });
  ['pointerup', 'pointercancel'].forEach(function (k) { canvas.addEventListener(k, function () { held = false; }); });

  /* ---------- play ---------- */
  var index = 0, clock = 0, previous = 0, running = false;
  function showing() { return layer.style.visibility === 'visible' && !document.hidden && hero.style.opacity !== '0'; }
  function smooth(t) { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }
  function frame(now) {
    if (!showing()) { running = false; return; }
    var dt = Math.min(0.1, (now - previous) / 1000 || 0);
    previous = now;
    if (!held) { clock += dt; spin += velocity; velocity *= 0.92; spin *= 0.985; }

    var cycle = FORM + HOLD + BREAK + DRIFT;
    if (clock >= cycle) { clock -= cycle; index = (index + 1) % shapes.length; }   // the change happens inside the swirl
    var shape = shapes[index % shapes.length];
    canvas.dataset.shape = shape.name;
    var loose = clock < FORM ? 1 - smooth(clock / FORM) : smooth((clock - FORM - HOLD) / BREAK);
    if (still) loose = 0;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    point(shape);
    gl.uniform1f(U.uLoose, loose);
    gl.uniform1f(U.uTime, now / 1000);
    gl.uniform1f(U.uYaw, spin + (still ? 0 : Math.sin(now / 1000 * 0.45) * 0.45));
    gl.uniform1f(U.uSpacing, shape.spacing);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform2f(U.uCentre, box.x * box.dpr, box.y * box.dpr);
    gl.uniform1f(U.uScale, box.r * box.dpr);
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
    if (is && !was) { index = 0; clock = 0; spin = 0; velocity = 0; }
    was = is;
    if (is) start();
  }).observe(layer, { attributes: true, attributeFilter: ['style'] });
  document.addEventListener('visibilitychange', start);
  window.addEventListener('scroll', start, { passive: true });
  window.addEventListener('resize', function () { layout(); start(); });

  function begin() {
    layout(); load(0);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  }
  if (document.readyState === 'complete') begin(); else window.addEventListener('load', begin);
})();
