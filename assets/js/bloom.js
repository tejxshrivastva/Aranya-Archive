/* The gerbera at the foot of the page: 48 photographs of the model, one every 7.5 degrees.
   Like the plant on the first screen it stays put until it is dragged, then springs back to its resting angle.
   Nothing is loaded until the footer is near. */
(function () {
  var foot = document.querySelector('.footer');
  var box = foot && foot.querySelector('.footer__bloom');
  var canvas = box && box.querySelector('canvas');
  if (!canvas || !window.IntersectionObserver) return;
  var ctx = canvas.getContext('2d');
  var grab = document.createElement('div');
  grab.className = 'footer__grab';
  box.appendChild(grab);
  var COUNT = 48, SKIP = window.matchMedia('(max-width: 820px)').matches ? 2 : 1;   // phones take every other angle
  var REST = 30;                                   // the angle it rests at (frame 04)
  var SPIN = 0.63;                                 // degrees of turn per pixel dragged, as on the first screen
  var frames = [], shown = -1, visible = false, running = false, last = 0;
  var turned = REST, velocity = 0, target = REST, springing = false, dragging = false, lastX = 0, lastT = 0;

  function load() {
    if (frames.length) return;
    function get(i, then) {
      var img = new Image();
      img.decoding = 'async';
      img.onload = function () { shown = -1; draw(); if (then) then(); };
      img.src = 'assets/gerbera/' + (i < 10 ? '0' : '') + i + '.webp?v=2';
      frames[i] = img;
    }
    var rest = Math.round(REST / (360 / COUNT));
    get(rest, function () { for (var i = 0; i < COUNT; i += SKIP) if (i !== rest) get(i); });   // the angle you see first, then the turn
  }
  function draw() {
    var i = Math.round(turned / (360 / COUNT * SKIP)) * SKIP;
    i = ((i % COUNT) + COUNT) % COUNT;
    var img = frames[i];
    if (i === shown || !img || !img.complete || !img.naturalWidth) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    shown = i;
  }

  /* where it stands: the petals end just above the big name, lying across the white boxes and the black.
     In each photograph the petals run from 4% to 42% of its height and the stem ends at 99%. */
  function fit() {
    var name = [].filter.call(foot.querySelectorAll('.footer__title svg'), function (svg) { return svg.getBoundingClientRect().width; })[0];   // one line, or two on phones
    var list = foot.querySelector('.footer__menu--kinds a:last-child');
    var form = foot.querySelector('.footer__form');
    if (!name || !list || !form) return;
    var f = foot.getBoundingClientRect(), n = name.getBoundingClientRect();
    var headBottom = n.top - f.top + n.height * 17.8 / name.viewBox.baseVal.height - 8;   // where the letters start, 17.8 units down
    var h = 430;
    if (window.innerWidth <= 820) {                                        // the flower fits between the email box and the name
      h = Math.max(300, Math.min(560, (headBottom - (form.getBoundingClientRect().bottom - f.top) - 4) / 0.38));
      h = Math.max(h, (f.height - headBottom) / 0.57 + 4);
    } else {
      var room = form.getBoundingClientRect().left - (f.left + f.width * 0.483) - 8;      // stop short of the email box
      h = Math.max(460, Math.min(860, f.height * 0.76));
      h = Math.min(h, room * 2 * 1400 / 884, (headBottom - (list.getBoundingClientRect().bottom - f.top)) / 0.38);   // never over the list
      h = Math.max(h, (f.height - headBottom) / 0.57 + 4);                               // the stem always reaches the bottom edge
    }
    box.style.height = Math.round(h) + 'px';
    box.style.top = Math.round(headBottom - h * 0.42) + 'px';
    box.style.bottom = 'auto';
  }

  function frame(now) {
    if (!springing || !visible || document.hidden) { running = false; return; }
    var dt = Math.min(0.033, (now - last) / 1000); last = now;
    velocity += (-40 * (turned - target) - 6 * velocity) * dt;      // damped spring: a little overshoot, then rest
    turned += velocity * dt;
    if (Math.abs(turned - target) < 0.3 && Math.abs(velocity) < 2) { turned = target; velocity = 0; springing = false; }
    draw();
    requestAnimationFrame(frame);
  }
  function run() {
    if (!running && springing && visible) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  }

  grab.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    dragging = true; springing = false; lastX = e.clientX; lastT = e.timeStamp; velocity = 0;
    try { grab.setPointerCapture(e.pointerId); } catch (err) {}
  });
  grab.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var step = (e.clientX - lastX) * SPIN, dt = Math.max(1, e.timeStamp - lastT) / 1000;
    turned += step;
    velocity = 0.7 * velocity + 0.3 * (step / dt);
    lastX = e.clientX; lastT = e.timeStamp;
    draw();
  });
  function drop(e) {
    if (!dragging) return;
    dragging = false;
    velocity = e.timeStamp - lastT > 90 ? 0 : Math.max(-800, Math.min(800, velocity));   // keep the flick's momentum…
    target = REST + Math.round((turned - REST) / 360) * 360;                             // …then settle back to rest
    springing = true;
    run();
  }
  grab.addEventListener('pointerup', drop);
  grab.addEventListener('pointercancel', drop);

  new IntersectionObserver(function (entries) {
    if (entries[entries.length - 1].isIntersecting) load();
  }, { rootMargin: '120% 0px' }).observe(foot);
  new IntersectionObserver(function (entries) {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible) { fit(); draw(); run(); }
  }).observe(foot);
  new IntersectionObserver(function (entries) {
    document.body.classList.toggle('at-name', entries[entries.length - 1].isIntersecting);
  }, { threshold: 0.35 }).observe(foot.querySelector('.footer__sign'));
  window.addEventListener('resize', fit);
  window.addEventListener('load', fit);
  document.addEventListener('visibilitychange', run);
  if (document.fonts) document.fonts.ready.then(fit);
  fit();
})();
