"""Local dev server for beastarts.tv.

    python tools/serve.py [port]

- Runs tools/build.py first (generates /x/<slug>/ pages, sitemap, 404).
- Serves the repo root as static files on 127.0.0.1 only.
- Dev-only endpoints (never deployed, GitHub Pages is static):
    GET /__dev/list?dir=private/<slug>  -> JSON list of files under that folder
    PUT /__dev/write?path=experiences/<slug>/<file>  -> writes the request body
  Used by tools/protect.html (encrypt a private folder) and for capturing covers.
"""
import http.server
import json
import os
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


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8791
    if subprocess.run([sys.executable, str(ROOT / "tools" / "build.py")]).returncode:
        print("!! build failed (see above) — serving anyway; fix catalog.json and restart", file=sys.stderr)
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.ThreadingTCPServer(("127.0.0.1", port), Handler) as httpd:
        print(f"Serving {ROOT} on http://localhost:{port}")
        httpd.serve_forever()


if __name__ == "__main__":
    main()
