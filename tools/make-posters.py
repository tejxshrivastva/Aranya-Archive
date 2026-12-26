# Retakes the pictures of the plant (assets/poster) that show while the 3D one loads.
# Run  python3 -I tools/make-posters.py  from the site folder, open http://localhost:4630/?place
# once in a laptop-sized window and once in a phone-sized one, and run this in the browser console each time
# (use "d" for the laptop, "m" for the phone):
#
#   const n = "d"; requestAnimationFrame(() => requestAnimationFrame(() => [["pot","heroPot"],["leaves","heroLeaves"]].forEach(async ([k, id]) =>
#     fetch("/save/" + k + "-" + n, { method: "POST", body: await (await fetch(document.getElementById(id).toDataURL())).blob() }))))
#
# Each picture is saved straight into assets/poster (needs Pillow: pip install pillow).
import functools, http.server, io, os, re
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WIDTH = {"d": 1444, "m": 754}


class Handler(http.server.SimpleHTTPRequestHandler):
    def do_POST(self):
        m = re.fullmatch(r"/save/(pot|leaves)-(d|m)", self.path)
        if not m:
            self.send_response(404)
            self.end_headers()
            return
        im = Image.open(io.BytesIO(self.rfile.read(int(self.headers["Content-Length"])))).convert("RGBA")
        w = WIDTH[m.group(2)]
        if im.width > w:
            im = im.convert("RGBa").resize((w, round(im.height * w / im.width)), Image.LANCZOS).convert("RGBA")
        out = os.path.join(ROOT, "assets", "poster", "%s-%s.webp" % m.groups())
        im.save(out, "WEBP", quality=82, alpha_quality=90, method=6)
        print("saved", out, im.size)
        self.send_response(200)
        self.end_headers()


http.server.ThreadingHTTPServer(("127.0.0.1", 4630), functools.partial(Handler, directory=ROOT)).serve_forever()
