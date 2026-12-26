/* The gerbera at the foot of the page: 48 photographs of the model, one every 7.5 degrees.
   Moving the cursor turns it, dragging spins it all the way round. Nothing is loaded until the footer is near. */
(function () {
  var foot = document.querySelector('.footer');
  var box = foot && foot.querySelector('.footer__bloom');
  var canvas = box && box.querySelector('canvas');
  if (!canvas || !window.IntersectionObserver) return;
  var ctx = canvas.getContext('2d');
  var COUNT = 48, SKIP = window.matchMedia('(max-width: 820px)').matches ? 2 : 1;   // phones take every other angle
  var frames = [], shown = -1, visible = false, running = false;
  var turned = 0, velocity = 0, lean = 0, leanNow = 0, dragging = false, lastX = 0, movedAt = 0;

  function load() {
    if (frames.length) return;
    for (var i = 0; i < COUNT; i += SKIP) {
      var img = new Image();
      img.decoding = 'async';
      img.onload = function () { shown = -1; run(); };
      img.src = 'assets/gerbera/' + (i < 10 ? '0' : '') + i + '.webp';
      frames[i] = img;
    }
  }

  /* where it stands: the middle of the petals on the line where the white boxes end and the black begins */
  function fit() {
    var top = foot.querySelector('.footer__top');
    if (!top) return;
    var f = foot.getBoundingClientRect();
    var edge = top.getBoundingClientRect().bottom - f.top;
    var phone = window.innerWidth <= 820;
    var h = phone ? 320 : Math.round(Math.max(Math.min(640, Math.max(340, f.height * 0.56)), (f.height - edge) / 0.8 + 4));   // the stem always reaches the bottom edge
    box.style.height = h + 'px';
    box.style.top = Math.round(edge - h * (phone ? 0.26 : 0.2)) + 'px';
    box.style.bottom = 'auto';
  }

  function frame() {
    if (!visible || document.hidden) { running = false; return; }
    if (!dragging) { turned += velocity; velocity *= 0.93; }
    leanNow += (lean - leanNow) * 0.08;
    var angle = turned + leanNow;                          // the gentle sway while idle is in the stylesheet
    var i = Math.round(angle / (360 / COUNT * SKIP)) * SKIP;
    i = ((i % COUNT) + COUNT) % COUNT;
    var img = frames[i];
    if (i !== shown && img && img.complete && img.naturalWidth) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      shown = i;
    }
    requestAnimationFrame(frame);
  }
  function run() {
    if (!running && visible) { running = true; requestAnimationFrame(frame); }
  }

  canvas.addEventListener('pointerdown', function (e) {
    dragging = true; lastX = e.clientX; velocity = 0;
    turned += leanNow; lean = leanNow = 0;                 // carry on from the angle on screen
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    velocity = (e.clientX - lastX) * 0.8; lastX = e.clientX;
    turned += velocity; movedAt = e.timeStamp;
  });
  function drop(e) {
    if (e.timeStamp - movedAt > 90) velocity = 0;          // held still before letting go: no spin-on
    dragging = false;
  }
  canvas.addEventListener('pointerup', drop);
  canvas.addEventListener('pointercancel', drop);
  foot.addEventListener('pointermove', function (e) {
    if (dragging || e.pointerType !== 'mouse') return;
    var r = box.getBoundingClientRect();
    var side = (e.clientX - (r.left + r.width / 2)) / (foot.offsetWidth / 2);
    lean = Math.max(-1, Math.min(1, side)) * 75;           // it turns to face the cursor
  }, { passive: true });
  foot.addEventListener('pointerleave', function () { lean = 0; });

  new IntersectionObserver(function (entries) {
    if (entries[entries.length - 1].isIntersecting) load();
  }, { rootMargin: '120% 0px' }).observe(foot);
  new IntersectionObserver(function (entries) {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible) { fit(); run(); }
  }).observe(foot);
  window.addEventListener('resize', function () { fit(); run(); });
  window.addEventListener('load', fit);
  document.addEventListener('visibilitychange', run);
  if (document.fonts) document.fonts.ready.then(fit);
  fit();
})();
