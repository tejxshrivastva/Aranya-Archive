/* Hero 3D plant (home page only).

   A potted monstera stands behind / in front of the big "Aranya Archive" name:
     · the POT is drawn on a canvas BEHIND the text,
     · the LEAVES are drawn on a second canvas ABOVE the text,
   so the leaves overlap the letters while the pot sits behind them. Both canvases render the
   same plant with the same camera. The pot is also rendered (invisibly, depth only) in the leaf
   scene so leaves that are behind the pot stay hidden by it.

   · It does not rotate on its own. The leaves sway a little (a vertex-shader bend, strongest at
     the tips; the pot is still).
   · Drag it: it spins on its vertical axis and is pulled sideways with your hand, then springs back. The vertical
     angle (pitch) is LOCKED on the live page; it can only be changed in placement mode.
   · Placement mode: open the page with ?place and drag / scroll / arrow-keys to put the plant
     exactly where you want it; the panel shows the numbers to copy or screenshot, which then get
     written into PLACEMENT below.

   Self-hosted three.js bundle (assets/vendor/three-plant.min.js); models in assets/models. */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, MeshStandardMaterial, MeshBasicMaterial,
  TextureLoader, PMREMGenerator, SRGBColorSpace, NeutralToneMapping, DirectionalLight, MathUtils,
  GLTFLoader, RoomEnvironment, MeshoptDecoder
} from '../vendor/three-plant.min.js';

(function () {
  var hero = document.querySelector('.hero');
  var potCanvas = document.getElementById('heroPot');
  var leafCanvas = document.getElementById('heroLeaves');
  if (!hero || !potCanvas || !leafCanvas) return;

  /* ---------- where the plant stands ----------
     x     centre of the plant, as a share of the page width (0 = left edge, 1 = right edge)
     y     height of its centre above the bottom edge, in page widths (the name sits at the bottom)
     size  height of the plant's box, in page widths
     yaw   resting turn in degrees
     pitch camera angle above the plant, in degrees (0 = straight on, more = looking down on the soil)
     Sizes are tied to the page WIDTH, like the name, so plant and name keep their relationship. */
  var PLACEMENT = window.ARANYA_PLANT;               // the numbers live in index.html, shared with the plant's picture
  var ASPECT = 1.3;                                   // plant box width / height

  var isMobile = window.matchMedia('(max-width: 820px)').matches;
  var layoutKey = isMobile ? 'mobile' : 'desktop';
  var conn = navigator.connection || {};
  var lite = isMobile || conn.saveData === true;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PLACE = /[?&]place(=|&|$)/.test(location.search);
  var STORE = 'aranya.plant.' + layoutKey;

  var cfg = {};
  Object.keys(PLACEMENT[layoutKey]).forEach(function (k) { cfg[k] = PLACEMENT[layoutKey][k]; });
  if (PLACE) {
    try { var saved = JSON.parse(localStorage.getItem(STORE)); if (saved) Object.keys(cfg).forEach(function (k) { if (typeof saved[k] === 'number') cfg[k] = saved[k]; }); } catch (e) {}
  }

  /* ---------- load models + textures ---------- */
  var base = new URL('../models/', import.meta.url);
  var sfx = lite ? '-lite' : '';
  var gltf = new GLTFLoader();
  gltf.setMeshoptDecoder(MeshoptDecoder);
  var texLoader = new TextureLoader();
  function loadGeo(name) {
    return new Promise(function (res, rej) {
      gltf.load(new URL(name + sfx + '.glb', base).href, function (g) {
        // keep the file's own transform: the compressed positions are stored relative to a node scale / offset
        g.scene.updateMatrixWorld(true);
        var part = null; g.scene.traverse(function (o) { if (o.isMesh && !part) part = { geo: o.geometry, matrix: o.matrixWorld.clone() }; });
        part ? res(part) : rej(new Error('no mesh in ' + name));
      }, undefined, rej);
    });
  }
  function loadTex(name, srgb) {
    return new Promise(function (res, rej) {
      texLoader.load(new URL(name, base).href, function (t) { t.flipY = false; if (srgb) t.colorSpace = SRGBColorSpace; res(t); }, undefined, rej);
    });
  }

  Promise.all([loadGeo('leaves'), loadGeo('pot'), loadTex('plant-color' + sfx + '.webp', true), loadTex('plant-mr' + sfx + '.webp', false), loadTex('plant-normal' + sfx + '.webp', false)])
    .then(function (r) { start(r[0], r[1], r[2], r[3], r[4]); })
    .catch(function (e) { console.error('Hero plant failed to load', e); });

  /* Surface detail added in the shader, in the model's own 3D space so there are no texture seams.
     The one texture holds three materials; they are told apart by colour: leaf/stem, soil, pot. */
  var NOISE = [
    'float aHash(vec3 p){ p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }',
    'float aNoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(mix(aHash(i), aHash(i + vec3(1,0,0)), f.x), mix(aHash(i + vec3(0,1,0)), aHash(i + vec3(1,1,0)), f.x), f.y),',
    '             mix(mix(aHash(i + vec3(0,0,1)), aHash(i + vec3(1,0,1)), f.x), mix(aHash(i + vec3(0,1,1)), aHash(i + vec3(1,1,1)), f.x), f.y), f.z); }'
  ].join('\n');
  function realistic(shader, part) {
    var e = part.matrix.elements;
    shader.uniforms.aS = { value: Math.hypot(e[0], e[1], e[2]) };
    shader.uniforms.aT = { value: [e[12], e[13], e[14]] };
    shader.vertexShader = 'uniform float aS;\nuniform vec3 aT;\nvarying vec3 vObj;\n' +
      shader.vertexShader.replace('#include <project_vertex>', 'vObj = position * aS + aT;\n#include <project_vertex>');
    shader.fragmentShader = 'varying vec3 vObj;\n' + NOISE + '\n' + shader.fragmentShader
      .replace('#include <map_fragment>', [
        '#include <map_fragment>',
        'vec3 ac = diffuseColor.rgb; float aMax = max(ac.r, max(ac.g, ac.b)), aMin = min(ac.r, min(ac.g, ac.b));',
        'float isLeaf = step(max(ac.r, ac.b) * 1.2, ac.g);',
        'float isSoil = (1.0 - isLeaf) * step(ac.g * 1.35, ac.r);',
        'float isPot = (1.0 - isLeaf) * (1.0 - isSoil) * step(aMax - aMin, aMax * 0.3);',
        'float nBig = aNoise(vObj * 9.0), nMid = aNoise(vObj * 28.0), nFine = aNoise(vObj * 150.0);',
        '// leaves: deep natural green, blotchy like a real leaf, darker inside the canopy',
        'vec3 leafC = pow(ac, vec3(1.08)) * vec3(0.8, 0.6, 1.0);',
        'leafC *= 0.76 + 0.46 * nBig + 0.24 * nMid;',
        'leafC = mix(leafC, leafC * vec3(1.55, 1.12, 0.55), smoothstep(0.55, 0.85, aNoise(vObj * 4.0 + 7.0)) * 0.55);',
        'leafC *= 0.9 + 0.2 * nFine;',
        'leafC *= mix(0.55, 1.08, smoothstep(0.08, 0.62, length(vObj.xz) + max(vObj.y - 0.25, 0.0) * 0.8));',
        '// soil: dark, grainy potting mix',
        'vec3 soilC = ac * vec3(0.3, 0.3, 0.32) * (0.35 + 1.5 * aNoise(vObj * 75.0)) * (0.75 + 0.5 * nFine);',
        '// pot: speckled stoneware',
        'vec3 potC = ac * vec3(1.02, 0.99, 0.93) * (0.84 + 0.2 * nBig + 0.1 * nMid);',
        'potC *= 1.0 - 0.34 * smoothstep(0.76, 0.9, aNoise(vObj * 130.0));',
        'potC *= 1.0 - 0.14 * smoothstep(0.8, 0.92, aNoise(vObj * 55.0 + 3.0));',
        'diffuseColor.rgb = mix(mix(mix(ac, leafC, isLeaf), soilC, isSoil), potC, isPot);'
      ].join('\n'))
      .replace('#include <roughnessmap_fragment>', [
        '#include <roughnessmap_fragment>',
        'roughnessFactor = mix(roughnessFactor, 0.34 + 0.3 * nMid, isLeaf);      // waxy, uneven shine',
        'roughnessFactor = mix(roughnessFactor, 1.0, isSoil);',
        'roughnessFactor = mix(roughnessFactor, 0.3 + 0.35 * aNoise(vObj * 16.0), isPot);'
      ].join('\n'))
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = 0.0;')
      .replace('#include <normal_fragment_maps>', [
        '#include <normal_fragment_maps>',
        'float aH = isSoil * aNoise(vObj * 70.0) * 0.014 + isPot * (aNoise(vObj * 95.0) * 0.0012 + nMid * 0.0016) + isLeaf * nMid * 0.0022;',
        'vec3 sX = dFdx(-vViewPosition), sY = dFdy(-vViewPosition), R1 = cross(sY, normal), R2 = cross(normal, sX);',
        'float aDet = dot(sX, R1) * faceDirection;',
        'normal = normalize(abs(aDet) * normal - sign(aDet) * (dFdx(aH) * R1 + dFdy(aH) * R2));'
      ].join('\n'));
  }

  /* Real crumbs of potting mix (and a few flecks of perlite) sitting on the modelled soil. */
  function soilGranules(part, image) {
    var geo = part.geo, pos = geo.attributes.position, uv = geo.attributes.uv;
    if (!pos || !uv || !geo.index) return null;
    var size = 512, cv = document.createElement('canvas'); cv.width = cv.height = size;
    var cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(image, 0, 0, size, size);
    var px = cx.getImageData(0, 0, size, size).data, e = part.matrix.elements, k = Math.hypot(e[0], e[1], e[2]);
    var pts = [], top = -1e9;
    for (var i = 0; i < pos.count; i++) {
      var u = Math.min(size - 1, Math.max(0, Math.floor(uv.getX(i) * size))), v = Math.min(size - 1, Math.max(0, Math.floor(uv.getY(i) * size)));
      var o = (v * size + u) * 4, y = pos.getY(i) * k + e[13];
      if (y > top) top = y;
      if (px[o] > px[o + 1] * 1.3 && px[o] > 45) pts.push([pos.getX(i) * k + e[12], y, pos.getZ(i) * k + e[14]]);
    }
    pts = pts.filter(function (p) { return p[1] > top - 0.16; });
    if (pts.length < 50) return null;
    var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var f = (1 + Math.sqrt(5)) / 2;
    var V = [[-1,f,0],[1,f,0],[-1,-f,0],[1,-f,0],[0,-1,f],[0,1,f],[0,-1,-f],[0,1,-f],[f,0,-1],[f,0,1],[-f,0,-1],[-f,0,1]];
    var F = [0,11,5, 0,5,1, 0,1,7, 0,7,10, 0,10,11, 1,5,9, 5,11,4, 11,10,2, 10,7,6, 7,1,8, 3,9,4, 3,4,2, 3,2,6, 3,6,8, 3,8,9, 4,9,5, 2,4,11, 6,2,10, 8,6,7, 9,8,1];
    var tones = [[0.012, 0.007, 0.004], [0.028, 0.015, 0.007], [0.06, 0.03, 0.012], [0.11, 0.052, 0.02], [0.45, 0.41, 0.33]];
    var N = 1500, P = new Float32Array(N * F.length * 3), C = new Float32Array(N * F.length * 3), w = 0;
    for (var g = 0; g < N; g++) {
      var at = pts[Math.floor(rnd() * pts.length)], t = rnd(), tone = tones[t < 0.34 ? 0 : t < 0.66 ? 1 : t < 0.86 ? 2 : t < 0.965 ? 3 : 4];
      var r = 0.0035 + Math.pow(rnd(), 2.4) * 0.0095, sx = 0.7 + rnd(), sy = 0.45 + rnd() * 0.6, sz = 0.7 + rnd(), a = rnd() * 6.283;
      var ca = Math.cos(a), sa = Math.sin(a), jx = (rnd() - 0.5) * 0.016, jz = (rnd() - 0.5) * 0.016;
      var verts = V.map(function (q) { var j = r * (0.6 + rnd() * 0.8) / 1.9, x = q[0] * j * sx, z = q[2] * j * sz; return [x * ca - z * sa, q[1] * j * sy, x * sa + z * ca]; });
      for (var n = 0; n < F.length; n++) {
        var q = verts[F[n]];
        P[w] = at[0] + jx + q[0]; P[w + 1] = at[1] + r * 0.35 + q[1]; P[w + 2] = at[2] + jz + q[2];
        C[w] = tone[0]; C[w + 1] = tone[1]; C[w + 2] = tone[2]; w += 3;
      }
    }
    var Geo = geo.constructor, Attr = geo.index.constructor, out = new Geo();
    out.setAttribute('position', new Attr(P, 3)); out.setAttribute('color', new Attr(C, 3)); out.computeVertexNormals();
    var mesh = new Mesh(out, new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }

  function start(leafPart, potPart, colorTex, mrTex, normalTex) {
    function mk(part, material) {                                 // a mesh that carries the part's transform
      var m = new Mesh(part.geo, material);
      m.matrixAutoUpdate = false; m.matrix.copy(part.matrix);
      return m;
    }
    var dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
    var timeU = { value: 0 }, ampU = { value: 0 };
    var le = leafPart.matrix.elements;
    var sU = { value: Math.hypot(le[0], le[1], le[2]) };                  // the leaf mesh's node scale…
    var tU = { value: [le[12], le[13], le[14]] };                          // …and offset, to get back to model units in the shader

    function aim(camera) {                          // camera on a fixed arc around the plant, looking at its middle
      var p = (S && typeof S.pitch === 'number' ? S.pitch : cfg.pitch) * Math.PI / 180, d = 3.9;
      camera.position.set(0, d * Math.sin(p), d * Math.cos(p)); camera.lookAt(0, -0.05, 0);
    }
    function makeLayer(canvas) {
      var renderer = new WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
      renderer.setClearColor(0x000000, 0);
      renderer.toneMapping = NeutralToneMapping;
      renderer.toneMappingExposure = 1.05;
      var scene = new Scene();
      var pmrem = new PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.52;                              // low fill = deeper shade, more contrast
      var key = new DirectionalLight(0xfff3e2, 3.3); key.position.set(-2.6, 3.2, 2.4); scene.add(key);
      var rim = new DirectionalLight(0xdfeaff, 1.9); rim.position.set(2.8, 1.6, -2.6); scene.add(rim);
      if (!lite) {                                                    // the plant only moves when dragged, so shadows redraw only then
        renderer.shadowMap.enabled = true; renderer.shadowMap.type = 1; renderer.shadowMap.autoUpdate = false;
        key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 3.5;
        key.shadow.bias = -0.0004; key.shadow.normalBias = 0.012;
        var sc = key.shadow.camera; sc.left = sc.bottom = -1.4; sc.right = sc.top = 1.4; sc.near = 0.5; sc.far = 9; sc.updateProjectionMatrix();
      }
      var camera = new PerspectiveCamera(30, ASPECT, 0.1, 30);
      aim(camera);                                    // fixed angle (cfg.pitch); only changes in placement mode
      var group = new Group(); scene.add(group);
      return { renderer: renderer, scene: scene, camera: camera, group: group };
    }
    function makeMaterial() {
      var c = colorTex.clone(), m = mrTex.clone(), n = normalTex.clone();
      c.needsUpdate = m.needsUpdate = n.needsUpdate = true;
      return new MeshStandardMaterial({ map: c, normalMap: n, roughnessMap: m, metalnessMap: m, roughness: 1, metalness: 1 });
    }

    // behind the text: the pot (and soil)
    var potLayer = makeLayer(potCanvas);
    var potMat = makeMaterial();
    potMat.onBeforeCompile = function (shader) { realistic(shader, potPart); };
    var potMesh = mk(potPart, potMat); potMesh.castShadow = potMesh.receiveShadow = true;
    potLayer.group.add(potMesh);
    var soil = soilGranules(potPart, colorTex.image);
    if (soil) potLayer.group.add(soil);
    var leafShade = mk(leafPart, new MeshBasicMaterial({ colorWrite: false, depthWrite: false }));   // unseen; only throws leaf shadows on pot and soil
    leafShade.castShadow = true;
    potLayer.group.add(leafShade);

    // above the text: the leaves + stems, swaying; the pot is added only as an invisible depth occluder
    var leafLayer = makeLayer(leafCanvas);
    var leafMat = makeMaterial();
    leafMat.onBeforeCompile = function (shader) {
      shader.uniforms.uTime = timeU; shader.uniforms.uAmp = ampU; shader.uniforms.uS = sU; shader.uniforms.uT = tU;
      shader.vertexShader = 'uniform float uTime;\nuniform float uAmp;\nuniform float uS;\nuniform vec3 uT;\n' + shader.vertexShader.replace('#include <begin_vertex>', [
        '#include <begin_vertex>',
        'vec3 op = position * uS + uT;                                       // back to the model\'s own units',
        'float sh = clamp((op.y + 0.45) / 1.4, 0.0, 1.0);                    // 0 at the soil, 1 at the top',
        'float sw = sh * sh;                                                 // the tips move most, the base not at all',
        'float ph = uTime * 0.9 - sh * 1.4;                                  // one slow wave (~7 s) that travels up: tips trail the base',
        'vec3 sway = vec3(sin(ph), 0.0, 0.35 * sin(ph - 1.1)) * uAmp * sw;   // mostly side to side, a touch of depth',
        'transformed += sway / uS;                                           // (displacement is in model units)'
      ].join('\n'));
      realistic(shader, leafPart);
    };
    var leafMesh = mk(leafPart, leafMat); leafMesh.castShadow = leafMesh.receiveShadow = true;
    leafLayer.group.add(leafMesh);
    var occluder = mk(potPart, new MeshBasicMaterial({ colorWrite: false }));
    occluder.castShadow = true;
    occluder.renderOrder = -1;
    leafLayer.group.add(occluder);

    var layers = [potLayer, leafLayer];

    /* ---------- placement ---------- */
    function layout() {
      var W = hero.clientWidth, H = hero.clientHeight;
      var b = PLACEMENT.box(cfg, W, H, PLACE), left = b[0], top = b[1], boxW = b[2], boxH = b[3];
      hero.style.setProperty('--pl', left.toFixed(1) + 'px');
      hero.style.setProperty('--pt', top.toFixed(1) + 'px');
      hero.style.setProperty('--pw', boxW.toFixed(1) + 'px');
      hero.style.setProperty('--ph', boxH.toFixed(1) + 'px');
      layers.forEach(function (l) {
        l.renderer.setPixelRatio(dpr);
        l.renderer.setSize(Math.max(2, Math.round(boxW)), Math.max(2, Math.round(boxH)), false);
        l.camera.aspect = ASPECT; aim(l.camera); l.camera.updateProjectionMatrix();
      });
      boxWpx = boxW; boxHpx = boxH;
      if (PLACE) updatePanel();
    }
    var boxWpx = 1, boxHpx = 1;

    /* ---------- drag: spin on the vertical axis + displacement, then spring back ---------- */
    var rad = function (d) { return d * Math.PI / 180; };
    var S = { pitch: cfg.pitch, pvel: 0, rot: rad(cfg.yaw), vel: 0, dx: 0, dy: 0, vx: 0, vy: 0, drag: false, home: rad(cfg.yaw), px: 0, py: 0, sx: 0, sy: 0, lastX: 0, lastT: 0, spinVel: 0, target: rad(cfg.yaw), springing: false };
    var SPIN = 0.011;                                           // radians of turn per pixel dragged

    leafCanvas.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      try { leafCanvas.setPointerCapture(e.pointerId); } catch (err) {}
      S.drag = true; S.springing = false; S.sx = e.clientX; S.sy = e.clientY; S.lastX = e.clientX; S.lastT = performance.now(); S.spinVel = 0;
      S.baseRot = S.rot; S.baseDx = S.dx; S.baseDy = S.dy; S.basePitch = S.pitch;
      if (PLACE) { S.cx = cfg.x; S.cy = cfg.y; S.cyaw = cfg.yaw; S.cpitch = cfg.pitch; S.moveDrag = dragMode === 'move' || e.shiftKey; }
      hero.classList.add('is-dragging');
    });
    leafCanvas.addEventListener('pointermove', function (e) {
      if (!S.drag) return;
      var W = hero.clientWidth;
      if (PLACE) {                                              // placement mode: drag = turn + tilt the view (free, like a 3D viewer), or move the plant
        if (S.moveDrag) {
          cfg.x = S.cx + (e.clientX - S.sx) / W;
          cfg.y = S.cy - (e.clientY - S.sy) / W;
        } else {
          cfg.yaw = S.cyaw + (e.clientX - S.sx) * 0.4;           // sideways = turn the plant
          cfg.pitch = MathUtils.clamp(S.cpitch + (e.clientY - S.sy) * 0.25, -10, 85);   // up / down = change the camera angle
        }
        layout(); save();
        return;
      }
      var mx = e.clientX - S.sx;
      S.rot = S.baseRot + mx * SPIN;                            // spin follows the hand…
      S.dx = MathUtils.clamp(S.baseDx + mx * 0.4, -boxWpx * 0.4, boxWpx * 0.4);   // …and so does the plant itself, sideways only,
      var now = performance.now(), dt = Math.max(1, now - S.lastT);
      S.spinVel = 0.7 * S.spinVel + 0.3 * ((e.clientX - S.lastX) * SPIN / (dt / 1000));
      S.lastX = e.clientX; S.lastT = now;
    });
    function release() {
      if (!S.drag) return;
      S.drag = false; hero.classList.remove('is-dragging');
      if (PLACE) { cfg.yaw = ((cfg.yaw % 360) + 360) % 360; layout(); save(); return; }
      S.vel = MathUtils.clamp(S.spinVel, -14, 14);              // keep the flick's momentum…
      var turns = Math.round((S.rot - S.home) / (Math.PI * 2));
      S.target = S.home + turns * Math.PI * 2;                  // …then settle on the nearest resting turn
      S.pvel = 0;
      S.springing = true;
    }
    leafCanvas.addEventListener('pointerup', release);
    leafCanvas.addEventListener('pointercancel', release);

    /* ---------- render loop ---------- */
    var last = performance.now(), appliedPitch = S.pitch;
    function frame(now) {
      requestAnimationFrame(frame);
      if (hero.classList.contains('plant-off') || document.hidden) { last = now; return; }
      var dt = Math.min(0.033, (now - last) / 1000); last = now;
      timeU.value += dt;
      if (S.springing) {                                        // damped springs: a little overshoot, then rest
        var a = -40 * (S.rot - S.target) - 6 * S.vel; S.vel += a * dt; S.rot += S.vel * dt;
        var ax = -50 * S.dx - 8 * S.vx; S.vx += ax * dt; S.dx += S.vx * dt;
        var ay = -50 * S.dy - 8 * S.vy; S.vy += ay * dt; S.dy += S.vy * dt;
        var ap = -40 * (S.pitch - cfg.pitch) - 6 * S.pvel; S.pvel += ap * dt; S.pitch += S.pvel * dt;   // the view tilts back to its resting angle
        if (Math.abs(S.rot - S.target) < 0.0005 && Math.abs(S.vel) < 0.004 && Math.abs(S.dx) < 0.05 && Math.abs(S.dy) < 0.05 && Math.abs(S.vx) < 0.05 && Math.abs(S.pitch - cfg.pitch) < 0.03 && Math.abs(S.pvel) < 0.1) {
          S.pitch = cfg.pitch; S.pvel = 0; S.rot = S.target; S.vel = 0; S.dx = S.dy = S.vx = S.vy = 0; S.springing = false;
        }
      }
      if (PLACE) S.pitch = cfg.pitch;
      if (S.pitch !== appliedPitch) { appliedPitch = S.pitch; layers.forEach(function (l) { aim(l.camera); }); }
      var yaw = PLACE && !S.drag ? rad(cfg.yaw) : S.rot;
      if (PLACE) { S.home = rad(cfg.yaw); if (!S.drag && !S.springing) S.rot = S.home; }
      layers.forEach(function (l) {
        if (l.group.rotation.y !== yaw || !l.shadowed) { l.renderer.shadowMap.needsUpdate = true; l.shadowed = true; }
        l.group.rotation.y = yaw; l.renderer.render(l.scene, l.camera);
      });
      hero.style.setProperty('--dx', S.dx.toFixed(1) + 'px');
      hero.style.setProperty('--dy', '0px');
    }

    /* ---------- placement mode (?place) ---------- */
    var panel, readout, slider, dragMode = 'orbit';
    function save() { try { localStorage.setItem(STORE, JSON.stringify(cfg)); } catch (e) {} }
    function round(v, n) { var p = Math.pow(10, n); return Math.round(v * p) / p; }
    function configText() { return '{ x: ' + round(cfg.x, 3) + ', y: ' + round(cfg.y, 3) + ', size: ' + round(cfg.size, 3) + ', yaw: ' + Math.round(cfg.yaw) + ', pitch: ' + Math.round(cfg.pitch) + ' }'; }
    function updatePanel() {
      if (!readout) return;
      readout.textContent =
        'layout  ' + layoutKey + '  (page ' + hero.clientWidth + ' × ' + hero.clientHeight + ')\n' +
        'x       ' + round(cfg.x, 3).toFixed(3) + '   ' + (cfg.x * 100).toFixed(1) + '% across\n' +
        'y       ' + round(cfg.y, 3).toFixed(3) + '   up from the bottom, in widths\n' +
        'size    ' + round(cfg.size, 3).toFixed(3) + '   box height, in widths\n' +
        'yaw     ' + Math.round(cfg.yaw) + '°\n' +
        'angle   ' + Math.round(cfg.pitch) + '°   camera height (0 = straight on)\n\n' + layoutKey + ': ' + configText();
      if (slider && +slider.value !== Math.round(cfg.pitch)) slider.value = Math.round(cfg.pitch);
    }
    if (PLACE) {
      hero.classList.add('is-placing');
      panel = document.createElement('div');
      panel.className = 'place-panel';
      panel.innerHTML =
        '<strong>PLANT PLACEMENT</strong>' +
        '<span class="place-help">Drag the plant to turn it and tilt the view up / down (free, like a 3D viewer) · hold Shift (or pick Move) to drag it to a new place · scroll or + / − to resize · arrows nudge · H hides this panel. ' +
        'When it looks right, take a screenshot (or press Copy) and send it to me.</span>' +
        '<span class="place-mode">Drag to: <button type="button" data-m="orbit" class="is-on">Turn &amp; tilt</button><button type="button" data-m="move">Move</button></span>' +
        '<label class="place-angle">Angle <input type="range" min="-10" max="85" step="1"> <span>W / S</span></label>' +
        '<pre class="place-read"></pre>' +
        '<span class="place-btns"><button type="button" data-a="copy">Copy values</button><button type="button" data-a="reset">Reset</button><button type="button" data-a="hide">Hide panel</button></span>';
      document.body.appendChild(panel);
      readout = panel.querySelector('.place-read');
      slider = panel.querySelector('input[type=range]');
      slider.value = Math.round(cfg.pitch);
      slider.addEventListener('input', function () { cfg.pitch = +slider.value; layout(); save(); });
      panel.addEventListener('click', function (e) {
        var m = e.target.getAttribute && e.target.getAttribute('data-m');
        if (m) {
          dragMode = m;
          var mb = panel.querySelectorAll('[data-m]'); for (var q = 0; q < mb.length; q++) mb[q].classList.toggle('is-on', mb[q].getAttribute('data-m') === m);
          leafCanvas.style.cursor = m === 'move' ? 'move' : 'grab';
        }
        var a = e.target.getAttribute && e.target.getAttribute('data-a');
        if (a === 'copy') { var t = layoutKey + ': ' + configText(); if (navigator.clipboard) navigator.clipboard.writeText(t); e.target.textContent = 'Copied ✓'; setTimeout(function () { e.target.textContent = 'Copy values'; }, 1400); }
        if (a === 'reset') { try { localStorage.removeItem(STORE); } catch (x) {} location.reload(); }
        if (a === 'hide') panel.classList.add('is-hidden');
      });
      leafCanvas.addEventListener('wheel', function (e) {
        e.preventDefault();
        cfg.size = MathUtils.clamp(cfg.size * (1 - e.deltaY * 0.0012), 0.15, 2.2); layout(); save();
      }, { passive: false });
      window.addEventListener('keydown', function (e) {
        var big = e.shiftKey, step = big ? 0.01 : 0.002, k = e.key, used = true;
        if (k === 'ArrowLeft') cfg.x -= step; else if (k === 'ArrowRight') cfg.x += step;
        else if (k === 'ArrowUp') cfg.y += step; else if (k === 'ArrowDown') cfg.y -= step;
        else if (k === '+' || k === '=') cfg.size *= 1.02; else if (k === '-' || k === '_') cfg.size /= 1.02;
        else if (k === '[') cfg.yaw -= 5; else if (k === ']') cfg.yaw += 5;
        else if (k === 'w' || k === 'W') cfg.pitch = Math.min(85, cfg.pitch + (big ? 5 : 1)); else if (k === 's' || k === 'S') cfg.pitch = Math.max(-10, cfg.pitch - (big ? 5 : 1));
        else if (k === 'h' || k === 'H') panel.classList.toggle('is-hidden');
        else used = false;
        if (used) { e.preventDefault(); layout(); save(); }
      });
    }

    layout();
    if ('ResizeObserver' in window) new ResizeObserver(layout).observe(hero); else window.addEventListener('resize', layout);
    var posters = Array.prototype.slice.call(hero.querySelectorAll('.hero__poster'));
    function reveal() {                                       // swap the picture for the living plant, in the same pose
      if (!PLACE) layers.forEach(function (l) {               // drawn once before it is shown, so there is no blank frame
        l.group.rotation.y = S.rot; l.renderer.shadowMap.needsUpdate = true; l.shadowed = true; l.renderer.render(l.scene, l.camera);
      });
      hero.classList.add('plant-ready');
    }
    var waiting = [];                                          // the picture finishes arriving first
    posters.concat(document.getElementById('heroNote') || []).forEach(function (el) {
      if (el.getAnimations) waiting = waiting.concat(el.getAnimations().map(function (a) { return a.finished; }));
    });
    Promise.all(waiting).then(reveal, reveal);
    requestAnimationFrame(frame);
  }
})();
