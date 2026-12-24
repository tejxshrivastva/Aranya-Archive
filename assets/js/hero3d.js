/* Hero 3D plant (home page only).
   A compressed glTF of a potted monstera sits behind the big "Aranya Archive" name,
   centre-to-right, slowly turning; drag to turn it. Uses Google's <model-viewer>,
   self-hosted in assets/vendor (no CDN). The model is meshopt-compressed with WebP
   textures; phones / data-saver get a lighter copy. */
import { ModelViewerElement } from '../vendor/model-viewer.min.js';

(function () {
  var host = document.getElementById('heroModel');
  if (!host) return;

  // the compressed files need the meshopt decoder (a tiny self-hosted script)
  ModelViewerElement.meshoptDecoderLocation = new URL('../vendor/meshopt_decoder.js', import.meta.url).href;

  var conn = navigator.connection || {};
  var lite = window.matchMedia('(max-width: 820px)').matches || conn.saveData === true;
  var file = lite ? 'monstera-lite.glb' : 'monstera.glb';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var mv = document.createElement('model-viewer');
  mv.setAttribute('src', new URL('../models/' + file, import.meta.url).href);
  mv.setAttribute('alt', 'A potted monstera plant, slowly turning');
  mv.setAttribute('camera-orbit', '-25deg 82deg auto');
  mv.setAttribute('min-camera-orbit', 'auto 62deg auto');
  mv.setAttribute('max-camera-orbit', 'auto 98deg auto');
  mv.setAttribute('field-of-view', '28deg');
  mv.setAttribute('camera-controls', '');
  mv.setAttribute('disable-zoom', '');
  mv.setAttribute('disable-pan', '');
  mv.setAttribute('touch-action', 'pan-y');
  mv.setAttribute('interaction-prompt', 'none');
  mv.setAttribute('environment-image', 'neutral');
  mv.setAttribute('exposure', '1.1');
  mv.setAttribute('shadow-intensity', '0');
  mv.setAttribute('loading', 'eager');
  if (!reduced) {
    mv.setAttribute('auto-rotate', '');
    mv.setAttribute('auto-rotate-delay', '0');
    mv.setAttribute('rotation-per-second', '9deg');
  }
  // fade the plant in once it has downloaded, so the page never waits on it
  mv.addEventListener('load', function () { host.classList.add('is-ready'); });
  host.appendChild(mv);
})();
