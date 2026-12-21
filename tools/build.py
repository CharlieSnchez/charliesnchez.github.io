"""Build step for beastarts.tv (stdlib only — runs locally and in GitHub Actions).

    python tools/build.py

Reads experiences/catalog.json, validates it, and generates:
  x/<slug>/index.html   shareable page per experience (real <title>/OG tags for link previews)
  sitemap.xml
  404.html
Exits non-zero with a readable list of problems if the catalog is invalid.
"""
import hashlib
import html
import json
import re
import sys
from datetime import date
from pathlib import Path
from string import Template

ROOT = Path(__file__).resolve().parent.parent
CATALOG = ROOT / "experiences" / "catalog.json"
TEMPLATE = ROOT / "tools" / "templates" / "watch.html"
KINDS = {"hosted", "video", "external"}
# Download-weight limits per device tier (MB). Keep in sync with engine/perf.js TIERS.
TIER_MAX_MB = {"low": 5, "mid": 12, "high": 25}


def experience_weight(x):
    """Bytes a visitor downloads for a hosted experience (its folder, or its encrypted bundle)."""
    entry = ROOT / x["entry"]
    if x.get("protected"):
        return entry.stat().st_size
    return sum(p.stat().st_size for p in entry.parent.rglob("*") if p.is_file())
REQUIRED = ["slug", "title", "type", "kind", "date", "summary"]
INPUT_LABELS = {"touch": "Touch", "keyboard": "Keyboard", "mouse": "Mouse", "gamepad": "Gamepad", "tilt": "Tilt",
                "camera": "Camera", "microphone": "Microphone", "headphones": "Headphones", "head tracking": "Head tracking", "vr": "VR"}

e = lambda s: html.escape(str(s or ""), quote=True)


def fmt_date(iso):
    d = date.fromisoformat(iso)
    return f"{d.day} {d.strftime('%b')} {d.year}"


def asset(p):
    return p if not p or re.match(r"^(https?:)?/", p) else "/" + p


def paragraphs(text):
    out = []
    for para in re.split(r"\n\s*\n", (text or "").strip()):
        if not para:
            continue
        p = e(para).replace("\n", "<br>")
        p = re.sub(r"(https?://[^\s<]+)", r'<a href="\1" target="_blank" rel="noopener">\1</a>', p)
        out.append(f"<p>{p}</p>")
    return "\n".join(out)


def card(x):
    img = f'<img src="{e(asset(x["cover"]["image"]))}" alt="" loading="lazy">' if x.get("cover", {}).get("image") else ""
    clip = x.get("cover", {}).get("loop") or x.get("cover", {}).get("video")
    vid = f'<video muted loop playsinline preload="none" data-src="{e(asset(clip))}"></video>' if clip else ""
    lock = '<span class="badge lock" title="Password protected">🔒</span>' if x.get("protected") else ""
    return f'''<a class="card" href="/x/{e(x["slug"])}/" style="--accent:{e(x.get("accent", "#ff2a2a"))}">
  <div class="thumb"><div class="poster-fallback" aria-hidden="true">{e(x["title"][:1])}</div>{img}{vid}
    <div class="badges"><span class="badge">{e(x["type"])}</span></div>{lock}</div>
  <div class="meta"><h3>{e(x["title"])}</h3><p>{e(x["summary"])}</p><div class="date">{fmt_date(x["date"])}</div></div>
</a>'''


def validate(cat):
    errs, seen = [], set()
    for i, x in enumerate(cat.get("experiences", [])):
        where = f'experiences[{i}] ({x.get("slug", "?")})'
        for k in REQUIRED:
            if not x.get(k):
                errs.append(f"{where}: missing '{k}'")
        slug = x.get("slug", "")
        if slug and not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", slug):
            errs.append(f"{where}: slug must be lowercase-with-dashes")
        if slug in seen:
            errs.append(f"{where}: duplicate slug")
        seen.add(slug)
        if x.get("kind") not in KINDS:
            errs.append(f"{where}: kind must be one of {sorted(KINDS)}")
        try:
            date.fromisoformat(x.get("date", ""))
        except ValueError:
            errs.append(f"{where}: date must be YYYY-MM-DD")
        if x.get("kind") == "hosted":
            entry = x.get("entry", "")
            if not entry or not (ROOT / entry).is_file():
                errs.append(f"{where}: entry file not found: {entry!r}")
            if x.get("protected") and not entry.endswith(".enc"):
                errs.append(f"{where}: protected experiences must point 'entry' to an encrypted bundle (.enc)")
            if not x.get("protected") and entry.endswith(".enc"):
                errs.append(f"{where}: entry is a .enc bundle but 'protected' is not true")
            b = x.get("budget", {})
            tier = b.get("tier", "mid")
            if tier not in TIER_MAX_MB:
                errs.append(f"{where}: budget.tier must be one of {sorted(TIER_MAX_MB)}")
            elif entry and (ROOT / entry).is_file():
                mb = experience_weight(x) / 1048576
                limit = b.get("maxMB", TIER_MAX_MB[tier])
                if mb > limit:
                    errs.append(f"{where}: weighs {mb:.1f} MB, over its budget of {limit} MB (tier '{tier}'). "
                                "Compress assets (KTX2/Basis, Draco/Meshopt, AAC/Opus) or raise budget.maxMB consciously.")
        if x.get("kind") == "video" and not x.get("youtube"):
            errs.append(f"{where}: kind 'video' needs a 'youtube' id")
        for key in ("image", "video", "share", "loop", "poster"):
            p = x.get("cover", {}).get(key)
            if p and not re.match(r"^https?://", p) and not (ROOT / p).is_file():
                errs.append(f"{where}: cover.{key} not found: {p!r}")
    return errs


def main():
    cat = json.loads(CATALOG.read_text(encoding="utf-8"))
    errs = validate(cat)
    if errs:
        print("catalog.json has problems:\n  - " + "\n  - ".join(errs), file=sys.stderr)
        sys.exit(1)

    site = cat["site"]["url"].rstrip("/")
    exps = sorted(cat["experiences"], key=lambda x: x["date"], reverse=True)
    tpl = Template(TEMPLATE.read_text(encoding="utf-8"))
    out_root = ROOT / "x"

    for x in exps:
        url = f'{site}/x/{x["slug"]}/'
        data = dict(x, url=url)
        if x.get("protected"):
            data["version"] = hashlib.sha256((ROOT / x["entry"]).read_bytes()).hexdigest()[:16]
        image_path = asset(x.get("cover", {}).get("image", "images/favicon.png"))
        share_path = asset(x.get("cover", {}).get("share")) or image_path  # titled image for link previews
        inputs = "".join(f"<span>{e(INPUT_LABELS.get(i, i))}</span>" for i in x.get("input", []))
        meta = [f'<time datetime="{e(x["date"])}">{fmt_date(x["date"])}</time>']
        if x.get("duration"):
            meta.append(f'<span>{e(x["duration"])}</span>')
        inputs_html = f'<span class="inputs" aria-label="Input">{inputs}</span>' if inputs else ""
        ext = ' target="_blank" rel="noopener"'
        links = "".join(f'<a class="btn" href="{e(l["url"])}"{"" if l["url"].startswith("/") else ext}>{e(l["label"])}</a>'
                        for l in x.get("links", []))
        tags = "".join(f'<a href="/?q={e(t)}#archive">#{e(t)}</a>' for t in x.get("tags", []))
        related = [r for r in exps if r["slug"] != x["slug"] and not r.get("hidden")][:6]
        page = tpl.substitute(
            title=e(x["title"]), type=e(x["type"]), summary=e(x["summary"]), url=e(url),
            image=e(site + share_path), imagePath=e(image_path), accent=e(x.get("accent", "#ff2a2a")),
            aspect=e(x.get("aspect", "16/9")), lockLabel=" · Private" if x.get("protected") else "",
            metaHtml=f'<span>{" · ".join(meta)}</span>{inputs_html}', linksHtml=links, descriptionHtml=paragraphs(x.get("description") or x["summary"]),
            tagsHtml=tags, credits=e(x.get("credits", "")), relatedHtml="\n".join(card(r) for r in related),
            data=json.dumps(data, ensure_ascii=False).replace("</", "<\\/"),
        )
        d = out_root / x["slug"]
        d.mkdir(parents=True, exist_ok=True)
        (d / "index.html").write_text(page, encoding="utf-8")

    urls = [f"{site}/", f"{site}/about.html"] + [f'{site}/x/{x["slug"]}/' for x in exps if not x.get("protected") and not x.get("hidden")]
    (ROOT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"  <url><loc>{e(u)}</loc></url>\n" for u in urls) + "</urlset>\n", encoding="utf-8")

    (ROOT / "404.html").write_text(f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Not found — BEAST ARTS</title><link rel="icon" type="image/png" href="/images/favicon.png"><link rel="stylesheet" href="/assets/site.css">
<style>main{{min-height:100svh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:18px;padding:24px}}
h1{{font-family:var(--display);font-weight:normal;font-size:clamp(80px,18vw,200px);line-height:.8;color:var(--accent)}}p{{color:var(--muted)}}</style></head>
<body><main><h1>404</h1><p>This experience doesn’t exist (yet).</p><a class="btn primary" href="/#archive">Browse the archive</a></main></body></html>
''', encoding="utf-8")

    print(f"build ok: {len(exps)} experiences -> x/, sitemap.xml, 404.html")
    for x in exps:
        if x["kind"] == "hosted":
            b = x.get("budget", {}); tier = b.get("tier", "mid")
            print(f'  {x["slug"]:<22} {experience_weight(x) / 1048576:6.2f} MB / {b.get("maxMB", TIER_MAX_MB[tier])} MB  (tier {tier})')


if __name__ == "__main__":
    main()
