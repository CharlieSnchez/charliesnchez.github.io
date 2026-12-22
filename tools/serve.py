"""Local dev server for beastarts.tv.

    python tools/serve.py [port]

- Runs tools/build.py first (generates /x/<slug>/ pages, sitemap, 404).
- Serves the repo root as static files on 127.0.0.1 only.
- Dev-only endpoints (never deployed, GitHub Pages is static):
    GET /__dev/list?dir=private/<slug>  -> JSON list of files under that folder
    PUT /__dev/write?path=experiences/<slug>/<file>  -> writes the request body
    POST /__dev/loop?slug=<slug>&fps=30  -> experiences/<slug>/_rec/*.jpg -> loop.mp4 + loop.jpg (ffmpeg),
                                            sets cover.loop / cover.poster in catalog.json
  Used by tools/protect.html (encrypt a private folder), tools/loop.html (record a preview loop) and for capturing covers.
"""
import http.server
import json
import os
import re
import shutil
import socketserver
import subprocess
import sys
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WRITABLE = ("experiences/",)
LISTABLE = ("private/", "experiences/")


def safe_rel(rel: str, allowed: tuple) -> Path | None:
    rel = rel.replace("\\", "/").lstrip("/")
    if not (rel.rstrip("/") + "/").startswith(allowed):
        return None
    p = (ROOT / rel).resolve()
    return p if ROOT in p.parents else None


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _json(self, code, obj):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        u = urllib.parse.urlparse(self.path)
        if u.path == "/__dev/list":
            d = safe_rel(urllib.parse.parse_qs(u.query).get("dir", [""])[0], LISTABLE)
            if not d or not d.is_dir():
                return self._json(404, {"error": "not found"})
            files = sorted(str(p.relative_to(d)).replace("\\", "/") for p in d.rglob("*") if p.is_file())
            return self._json(200, {"files": files})
        # Pretty URLs: /x/<slug> -> /x/<slug>/index.html
        return super().do_GET()

    def do_PUT(self):
        u = urllib.parse.urlparse(self.path)
        if u.path != "/__dev/write":
            return self._json(404, {"error": "not found"})
        p = safe_rel(urllib.parse.parse_qs(u.query).get("path", [""])[0], WRITABLE)
        if not p:
            return self._json(403, {"error": "path not allowed"})
        n = int(self.headers.get("Content-Length", "0"))
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(self.rfile.read(n))
        return self._json(200, {"ok": True, "bytes": n, "path": str(p.relative_to(ROOT))})

    def do_POST(self):
        u = urllib.parse.urlparse(self.path)
        if u.path != "/__dev/loop":
            return self._json(404, {"error": "not found"})
        q = urllib.parse.parse_qs(u.query)
        slug = q.get("slug", [""])[0]
        fps = int(q.get("fps", ["30"])[0])
        if not re.fullmatch(r"[a-z0-9-]+", slug):
            return self._json(400, {"error": "bad slug"})
        try:
            return self._json(200, encode_loop(slug, fps))
        except Exception as ex:  # noqa: BLE001 — report to the tool page
            return self._json(500, {"error": str(ex)})


def encode_loop(slug: str, fps: int) -> dict:
    """Frames recorded by tools/loop.html -> a small H.264 loop + its first frame as poster (colours tagged bt709,
    so the browser shows video and poster alike), then point the catalog entry at them."""
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("ffmpeg not found on PATH")
    d = ROOT / "experiences" / slug
    rec = d / "_rec"
    if not rec.is_dir():
        raise RuntimeError(f"no frames in experiences/{slug}/_rec")
    run = lambda *a: subprocess.run([ffmpeg, "-v", "error", "-y", *a], check=True, capture_output=True)
    run("-framerate", str(fps), "-i", str(rec / "%04d.jpg"),
        "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
        "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-profile:v", "high", "-movflags", "+faststart", "-an",
        str(d / "loop.mp4"))
    run("-i", str(rec / "0000.jpg"), "-q:v", "4", str(d / "loop.jpg"))
    frames = len(list(rec.glob("*.jpg")))
    shutil.rmtree(rec, ignore_errors=True)   # OneDrive may hold the folder a moment: leftovers are harmless (git-ignored)
    # catalog: add / refresh cover.loop and cover.poster on this entry's one-line "cover" object
    cat = ROOT / "experiences" / "catalog.json"
    text = cat.read_text(encoding="utf-8")
    m = re.search(r'"slug":\s*"%s"' % re.escape(slug), text)
    catalog = "entry not found"
    if m:
        c = re.compile(r'"cover":\s*\{([^{}]*)\}').search(text, m.end())
        if c:
            body = re.sub(r',?\s*"(loop|poster)":\s*"[^"]*"', "", c.group(1)).rstrip()
            body = f'{body}, "loop": "experiences/{slug}/loop.mp4", "poster": "experiences/{slug}/loop.jpg" '
            text = text[:c.start(1)] + body + text[c.end(1):]
            cat.write_text(text, encoding="utf-8", newline="")
            catalog = "updated"
    kb = lambda p: round(p.stat().st_size / 1024)
    return {"ok": True, "frames": frames, "seconds": round(frames / fps, 2), "mp4KB": kb(d / "loop.mp4"),
            "posterKB": kb(d / "loop.jpg"), "catalog": catalog}


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8791
    if subprocess.run([sys.executable, str(ROOT / "tools" / "build.py")]).returncode:
        print("!! build failed (see above) — serving anyway; fix catalog.json and restart", file=sys.stderr)
    socketserver.TCPServer.allow_reuse_address = True
    socketserver.TCPServer.request_queue_size = 128   # the Studio asks for dozens of modules at once; the default (5) refuses some and it hangs on "Loading"
    with socketserver.ThreadingTCPServer(("127.0.0.1", port), Handler) as httpd:
        print(f"Serving {ROOT} on http://localhost:{port}")
        httpd.serve_forever()


if __name__ == "__main__":
    main()
