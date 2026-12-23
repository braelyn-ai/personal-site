#!/usr/bin/env python3
"""Build the generated parts of the blog from posts.json, rides.json, urbex.json and projects.json:

- feed.xml     RSS feed
- sitemap.xml  for search engines (robots.txt points at it)
- the latest posts and notes in index.html, every post in posts/index.html,
  every note on the wall in wall/index.html, and the ride and urbex lists in
  rides/index.html and urbex/index.html, the projects in projects/index.html, written as
  plain HTML between <!-- posts:start --> / <!-- posts:end --> style markers so
  crawlers and link previews see them without running JavaScript

Run it after editing posts.json or notes.json (new_ride.py, new_urbex.py and
new_note.py run it for you).
"""

import html
import json
import re
import unicodedata
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

BLOG_URL = "https://blog.braelyn.ai"
ROOT = Path(__file__).parent
DESCRIPTION = (
    "Braelyn Boynton on AI and codegen, startups, creative coding, "
    "and motorcycle trips around the world."
)


def load_section(name):
    path = ROOT / f"{name}.json"
    if not path.exists():
        return []
    with open(path) as f:
        entries = [{**e, "section": name} for e in json.load(f)]
    entries.sort(key=lambda e: e["date"], reverse=True)
    return entries


def load_entries():
    return load_section("posts"), load_section("rides"), load_section("urbex")


def link_preview(url):
    """The og:image a site gives its link previews, or None if it can't be read."""
    from urllib.parse import urljoin
    from urllib.request import Request, urlopen
    try:
        req = Request(url, headers={"User-Agent": "blog-build (link preview)"})
        with urlopen(req, timeout=10) as r:
            page = r.read(512_000).decode("utf-8", "replace")
    except Exception as err:
        print(f"projects.json: couldn't read {url} for its link preview ({err})")
        return None
    for tag in re.findall(r"<meta\b[^>]*>", page, re.I):
        if re.search(r'property=["\']og:image["\']', tag, re.I):
            m = re.search(r'content=["\']([^"\']+)', tag, re.I)
            if m:
                return urljoin(url, html.unescape(m.group(1)))
    return None


def load_projects():
    """Projects link out to other sites, so they keep the order projects.json gives them.

    A project without a "cover" gets its site's link preview image, looked up once and saved
    into projects.json, so later builds (and CI) never need the network."""
    path = ROOT / "projects.json"
    if not path.exists():
        return []
    projects = json.loads(path.read_text())
    changed = False
    for p in projects:
        if not p.get("cover") and p.get("url"):
            cover = link_preview(p["url"])
            if cover:
                p["cover"], changed = cover, True
    if changed:
        path.write_text(json.dumps(projects, indent=4, ensure_ascii=False) + "\n")
    return projects


def note_id(note, taken):
    """A note's permanent id (and page name): its date plus its title (or its first few words, without one)."""
    words = unicodedata.normalize("NFKD", note.get("title") or LINK.sub(lambda m: m.group(1) or "", note["text"]))
    words = re.findall(r"[a-z0-9]+", words.encode("ascii", "ignore").decode().lower())
    base = note["date"]
    for w in words[:8]:
        if len(base) + len(w) + 1 > 70:
            break
        base += "-" + w
    nid, n = base, 2
    while nid in taken:
        nid, n = f"{base}-{n}", n + 1
    return nid


def load_notes():
    """notes.json (the notes on the wall), newest first. Notes from the same day keep their order in the file.

    Gives any note without an id one, and saves it back, so its page URL never changes afterwards."""
    path = ROOT / "notes.json"
    if not path.exists():
        return []
    notes = json.loads(path.read_text())
    untitled = [n["date"] for n in notes if not (n.get("title") or "").strip()]
    if untitled:
        raise SystemExit(f"Every note needs a title (shown as \"on: <title>\"). Missing on: {', '.join(untitled)}")
    taken = {n["id"] for n in notes if n.get("id")}
    if not all(n.get("id") for n in notes):
        for n in reversed(notes):  # oldest first, so an older note keeps the plain id
            if not n.get("id"):
                n["id"] = note_id(n, taken)
                taken.add(n["id"])
        notes = [{"id": n["id"], **{k: v for k, v in n.items() if k != "id"}} for n in notes]
        path.write_text(json.dumps(notes, indent=2, ensure_ascii=False) + "\n")
    return sorted(notes, key=lambda n: n["date"], reverse=True)


def url_for(entry):
    return f"{BLOG_URL}/{entry['section']}/{entry['slug']}.html"


def generate_feed(entries):
    rss = ET.Element("rss", version="2.0", attrib={
        "xmlns:atom": "http://www.w3.org/2005/Atom",
    })
    channel = ET.SubElement(rss, "channel")

    ET.SubElement(channel, "title").text = "Braelyn's Blog"
    ET.SubElement(channel, "link").text = BLOG_URL
    ET.SubElement(channel, "description").text = DESCRIPTION
    ET.SubElement(channel, "language").text = "en-us"
    ET.SubElement(channel, "lastBuildDate").text = (
        datetime.now(timezone.utc).strftime("%a, %d %b %Y %H:%M:%S +0000")
    )

    atom_link = ET.SubElement(channel, "atom:link")
    atom_link.set("href", f"{BLOG_URL}/feed.xml")
    atom_link.set("rel", "self")
    atom_link.set("type", "application/rss+xml")

    for post in entries:
        item = ET.SubElement(channel, "item")
        ET.SubElement(item, "title").text = post["title"]
        url = url_for(post)
        ET.SubElement(item, "link").text = url
        ET.SubElement(item, "description").text = post.get("description", "")
        ET.SubElement(item, "guid", isPermaLink="true").text = url

        pub_date = datetime.strptime(post["date"], "%Y-%m-%d").replace(
            tzinfo=timezone.utc
        )
        ET.SubElement(item, "pubDate").text = pub_date.strftime(
            "%a, %d %b %Y %H:%M:%S +0000"
        )

        default_tags = {"rides": ["Rides"], "urbex": ["Urban Exploration"]}
        tags = post.get("tags") or default_tags.get(post["section"], [])
        for tag in tags:
            ET.SubElement(item, "category").text = tag

    tree = ET.ElementTree(rss)
    ET.indent(tree, space="  ")
    tree.write(ROOT / "feed.xml", xml_declaration=True, encoding="utf-8")


def modified_date(entry):
    """dateModified from the page's JSON-LD if it has one, else the publish date."""
    page = ROOT / entry["section"] / f"{entry['slug']}.html"
    if page.exists():
        m = re.search(r'"dateModified":\s*"(\d{4}-\d{2}-\d{2})', page.read_text())
        if m:
            return max(m.group(1), entry["date"])
    return entry["date"]


def generate_sitemap(posts, rides, urbex, notes, projects):
    ns = "http://www.sitemaps.org/schemas/sitemap/0.9"
    urlset = ET.Element("urlset", xmlns=ns)

    def add(loc, lastmod):
        url = ET.SubElement(urlset, "url")
        ET.SubElement(url, "loc").text = loc
        ET.SubElement(url, "lastmod").text = lastmod

    dated = [(e, modified_date(e)) for e in posts + rides + urbex]
    entry_dates = [d for _, d in dated]
    project_dates = [p["date"] for p in projects if p.get("date")]
    add(f"{BLOG_URL}/", max(entry_dates + [n["date"] for n in notes[:1]] + project_dates, default=None))
    if posts:
        add(f"{BLOG_URL}/posts/", max(modified_date(p) for p in posts))
    if notes:
        add(f"{BLOG_URL}/wall/", notes[0]["date"])
    for note in notes:
        add(f"{BLOG_URL}/wall/{note['id']}.html", note["date"])
    if rides:
        add(f"{BLOG_URL}/rides/", max(modified_date(r) for r in rides))
    if urbex:
        add(f"{BLOG_URL}/urbex/", max(modified_date(u) for u in urbex))
    if projects:
        add(f"{BLOG_URL}/projects/", max(project_dates or entry_dates, default=None))
    for entry, lastmod in sorted(dated, key=lambda x: x[0]["date"], reverse=True):
        add(url_for(entry), lastmod)

    tree = ET.ElementTree(urlset)
    ET.indent(tree, space="  ")
    tree.write(ROOT / "sitemap.xml", xml_declaration=True, encoding="utf-8")


# ---------------- Static lists in the HTML ----------------

def pretty_date(iso):
    d = datetime.strptime(iso, "%Y-%m-%d")
    return f"{d:%b} {d.day}, {d.year}"


def post_html(post, indent, base=""):
    e = lambda s: html.escape(s, quote=True)
    pad = " " * indent
    return (
        f'{pad}<article class="post-item">\n'
        f'{pad}    <a href="{base}posts/{e(post["slug"])}.html" class="post-link" data-slug="{e(post["slug"])}">\n'
        f'{pad}        <span class="post-title">{e(post["title"])}</span>\n'
        f'{pad}        <span class="post-desc">{e(post.get("description", ""))}</span>\n'
        f'{pad}        <span class="post-meta"><time datetime="{post["date"]}">{pretty_date(post["date"])}</time>'
        f' · {e(post.get("readTime", ""))}</span>\n'
        f'{pad}    </a>\n'
        f'{pad}</article>'
    )


LINK = re.compile(r"\[([^\]]+)\]\((https?://[^)\s]+)\)|(https?://[^\s<]+[^\s<.,;:!?)\]'\"])")


def note_text(text):
    """Plain text to HTML: blank lines split paragraphs, [label](url) and bare URLs become links."""
    def para(chunk):
        out, last = [], 0
        for m in LINK.finditer(chunk):
            out.append(html.escape(chunk[last:m.start()], quote=False))
            label, url = (m.group(1), m.group(2)) if m.group(2) else (m.group(3), m.group(3))
            out.append(f'<a href="{html.escape(url, quote=True)}">{html.escape(label, quote=False)}</a>')
            last = m.end()
        out.append(html.escape(chunk[last:], quote=False))
        return "<p>" + "".join(out).strip().replace("\n", "<br>") + "</p>"
    return "".join(para(c) for c in re.split(r"\n\s*\n", text.strip()) if c.strip())


def note_plain(text):
    """The note as plain text: links reduced to their labels (for titles and descriptions)."""
    return re.sub(r"\s+", " ", LINK.sub(lambda m: m.group(1) or m.group(3), text)).strip()


def paragraphs(text):
    return [c for c in re.split(r"\n\s*\n", text.strip()) if c.strip()]


PREVIEW_CHARS = 150  # where previews are cut without JavaScript; notes.js trims them to exactly two lines


def cut_text(text, limit):
    """Text cut to about `limit` characters at a word break (never inside a link), and whether it was cut."""
    if len(text) <= limit:
        return text, False
    cut = limit
    for m in LINK.finditer(text):
        if m.start() < cut < m.end():
            cut = m.start()
    space = text.rfind(" ", 0, cut)
    if space > limit // 2:
        cut = space
    return text[:cut].rstrip(" ,;:-—"), True


def note_body(note, href, full=False):
    """The whole note, or its opening ending in "… read more", as if the link were part of the text.

    The full first paragraph rides along in data-full, so notes.js can refit the preview to two lines."""
    if full:
        return f'<div class="note-text">{note_text(note["text"])}</div>'
    paras = paragraphs(note["text"])
    text, cut = cut_text(paras[0], PREVIEW_CHARS)
    body = note_text(text)
    if not (cut or len(paras) > 1):
        return f'<div class="note-text">{body}</div>'
    link = f'{"…" if cut else ""} <a class="note-more" href="{href}">read more</a>'
    body = body[:-len("</p>")] + link + "</p>"
    return f'<div class="note-text note-preview" data-full="{html.escape(note_plain(paras[0]), quote=True)}">{body}</div>'


def note_title(note, href=None):
    """"on: <title>", linking to the note's own page (except on that page)."""
    label = f'on: {html.escape(note["title"].strip(), quote=False)}'
    if href is None:
        return f'<h1 class="note-title">{label}</h1>'
    return f'<h3 class="note-title"><a href="{href}">{label}</a></h3>'


def note_card(note, indent):
    """A note as a small card, for the homepage's wall."""
    pad = " " * indent
    href = f'wall/{note["id"]}.html'
    return (
        f'{pad}<div class="note-card">\n'
        f'{pad}    <a class="post-meta note-date" href="{href}"><time datetime="{note["date"]}">{pretty_date(note["date"])}</time></a>\n'
        f'{pad}    {note_title(note, href)}\n'
        f'{pad}    {note_body(note, href)}\n'
        f'{pad}</div>'
    )


def note_post(note, indent, full=False):
    """A note in the timeline: avatar, name, handle, date (which links to the note's own page), title, text."""
    pad = " " * indent
    href = f'{note["id"]}.html'
    return (
        f'{pad}<div class="note">\n'
        f'{pad}    <img class="note-avatar" src="../assets/me.jpg" alt="" width="40" height="40" loading="lazy">\n'
        f'{pad}    <div class="note-body">\n'
        f'{pad}        <div class="note-head"><span class="note-name">Braelyn Boynton</span>'
        f' · <a class="note-date" href="{href}">'
        f'<time datetime="{note["date"]}">{pretty_date(note["date"])}</time></a></div>\n'
        f'{pad}        {note_title(note, None if full else href)}\n'
        f'{pad}        {note_body(note, href, full)}\n'
        f'{pad}    </div>\n'
        f'{pad}</div>'
    )


NOTE_PAGE_MARK = "<!-- Generated by generate_feed.py from notes.json. Edit notes.json, not this file. -->"


def note_page(note, wall_html):
    """A note's own page, built from the wall page's <head> and layout."""
    e = lambda s: html.escape(s, quote=True)
    plain = note_plain(note["text"])
    short = f'on: {note["title"].strip()}'
    desc = plain if len(plain) <= 200 else plain[:plain.rfind(" ", 0, 200)].rstrip(",;:-") + "…"
    url = f'{BLOG_URL}/wall/{note["id"]}.html'
    page = wall_html[:wall_html.index("<body>")]
    page = page.replace("<!DOCTYPE html>", "<!DOCTYPE html>\n" + NOTE_PAGE_MARK, 1)
    page = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{e(desc)}">', page)
    page = re.sub(r"<title>.*?</title>", f"<title>{e(short)} · Braelyn Boynton</title>", page)
    page = page.replace(f"{BLOG_URL}/wall/", url)
    page = page.replace('<meta property="og:type" content="website">', '<meta property="og:type" content="article">')
    page = re.sub(r'(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*"', rf'\1{e(short)}"', page)
    page = re.sub(r'(<meta (?:property="og:description"|name="twitter:description") content=")[^"]*"', rf'\1{e(desc)}"', page)
    return page + f"""<body>
    <header>
        <p><a href="./">← The wall</a></p>
    </header>

    <main>
        <div class="wall-feed note-single">
{note_post(note, 12, full=True)}
        </div>
    </main>

    <footer>
        <hr>
        <p><a href="./">← The wall</a> · <a href="../">The blog</a></p>
    </footer>
</body>

</html>
"""


def project_html(project, indent):
    """A project on /projects/: its link preview image (if it has one), name, description and site."""
    e = lambda s: html.escape(s, quote=True)
    pad = " " * indent
    host = re.sub(r"^https?://(www\.)?", "", project["url"]).rstrip("/")
    lines = [f'{pad}<a class="ride-item project-item" href="{e(project["url"])}" data-slug="{e(project["slug"])}">']
    if project.get("cover"):
        lines.append(f'{pad}    <img class="ride-thumb project-thumb" src="{e(project["cover"])}" alt="" loading="lazy">')
    lines.append(f'{pad}    <div>')
    lines.append(f'{pad}        <span class="post-title">{e(project["title"])}</span>')
    if project.get("description"):
        lines.append(f'{pad}        <span class="post-desc">{e(project["description"])}</span>')
    lines.append(f'{pad}        <span class="post-meta">{e(host)} ↗</span>')
    lines.append(f'{pad}    </div>')
    lines.append(f'{pad}</a>')
    return "\n".join(lines)


# ---------------- The homepage log ----------------
# Everything in one dated stream: essays, notes, rides, urbex spots and projects.

LOG_LABELS = {"essay": "Essay", "note": "Note", "ride": "Ride", "urbex": "Urbex", "project": "Project"}

# Line icons under each type label: 24x24, drawn with the label's colour
LOG_ICONS = {
    # a page with a folded corner and lines of text
    "essay": '<path d="M6 3h9l3 3v15H6z"/><path d="M15 3v3h3"/><path d="M9 11h6M9 14h6M9 17h4"/>',
    # a sticky note, corner peeled, with a scribble on it
    "note": '<path d="M4 4h16v11l-5 5H4z"/><path d="M15 20v-5h5"/>'
            '<path d="M7.5 9c1.2-1.4 2.1 1.4 3.3 0s2.1 1.4 3.3 0 2.1 1.4 2.4.4"/><path d="M7.5 13c1.2-1.4 2.1 1.4 3.3 0"/>',
    # a motorcycle: two wheels, seat into tank, engine block, raked fork with bars
    "ride": '<circle cx="5" cy="16.5" r="3.5"/><circle cx="19" cy="16.5" r="3.5"/>'
            '<path d="M5 16.5 7.5 11.5h5l2.5-2H17"/><path d="M19 16.5 15.5 7H13.5"/><path d="M9 16.5h5l-1-4h-3z"/>',
    # a building with a crack down the roof and a doorway
    "urbex": '<path d="M4 21V9l8-6 8 6v12z"/><path d="M12 3l-1.5 4 2.5 2-2 3"/><path d="M10 21v-4h4v4"/>',
    # a browser window: projects are sites
    "project": '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 9h18"/><path d="M6 7h.01M8.5 7h.01"/>',
}


def log_icon(t):
    return (f'<svg class="log-icon" viewBox="0 0 24 24" aria-hidden="true">{LOG_ICONS[t]}</svg>')


def route_path(gpx, points=240):
    """The ride's GPX track as an SVG path fitted into a 100x100 box, for the little outline in the log."""
    import math
    pts = []
    for tag in re.findall(r"<trkpt\b[^>]*>", (ROOT / gpx).read_text()):
        lat, lon = re.search(r'lat="([-\d.]+)"', tag), re.search(r'lon="([-\d.]+)"', tag)
        if lat and lon:
            pts.append((float(lat.group(1)), float(lon.group(1))))
    if len(pts) < 2:
        return ""
    pts = pts[:: max(1, len(pts) // points)] + [pts[-1]]
    k = math.cos(math.radians(sum(p[0] for p in pts) / len(pts)))
    xs, ys = [p[1] * k for p in pts], [-p[0] for p in pts]
    span = max(max(xs) - min(xs), max(ys) - min(ys)) or 1
    ox = (span - (max(xs) - min(xs))) / 2 - min(xs)
    oy = (span - (max(ys) - min(ys))) / 2 - min(ys)
    return " ".join(f'{"M" if i == 0 else "L"}{(x + ox) / span * 100:.1f} {(y + oy) / span * 100:.1f}'
                    for i, (x, y) in enumerate(zip(xs, ys)))


def log_entries(posts, notes, rides, urbex, projects):
    """Every entry with a type and a link, newest first."""
    out = ([{**p, "type": "essay", "href": f'posts/{p["slug"]}.html'} for p in posts]
           + [{**n, "type": "note", "href": f'wall/{n["id"]}.html'} for n in notes]
           + [{**r, "type": "ride", "href": f'rides/{r["slug"]}.html'} for r in rides]
           + [{**u, "type": "urbex", "href": f'urbex/{u["slug"]}.html'} for u in urbex])
    for p in projects:
        if p.get("date"):
            out.append({**p, "type": "project", "href": p["url"]})
        else:
            print(f'projects.json: "{p["title"]}" has no date, so it is left out of the homepage log')
    return sorted(out, key=lambda x: x["date"], reverse=True)


def log_row(x, indent):
    e = lambda s: html.escape(str(s), quote=True)
    pad = " " * indent
    t, href = x["type"], e(x["href"])
    d = datetime.strptime(x["date"], "%Y-%m-%d")
    external = t == "project"
    target = ' rel="noopener"' if external else ""
    slug = x.get("slug") or x.get("id")

    if t == "note":
        title = f'<span class="log-on">on:</span> {e(x["title"].strip())}'
        body = f'<div class="log-note">{note_text(paragraphs(x["text"])[0])}</div>'
    else:
        title = e(x["title"]) + (' <span class="log-ext" aria-hidden="true">↗</span>' if external else "")
        body = f'<p class="log-desc">{e(x["description"])}</p>' if x.get("description") else ""

    meta = []
    if t == "essay" and x.get("readTime"):
        meta.append(f'<span>{e(x["readTime"])}</span>')
    elif t == "ride":
        if x.get("distanceMi"):
            meta.append(f'<span class="log-num">{round(x["distanceMi"]):,} mi</span>')
        if x.get("bike"):
            meta.append(f'<span>{e(re.sub(r"^\d{4} ", "", x["bike"]))}</span>')
        path = route_path(x["gpx"]) if x.get("gpx") else ""
        if path:
            meta.append(f'<svg class="log-route" viewBox="-4 -4 108 108" aria-hidden="true"><path d="{path}"/></svg>')
    elif t == "urbex":
        if x.get("area"):
            meta.append(f'<span>{e(x["area"])}</span>')
        meta += [f'<span class="urbex-badge urbex-{f}">{f}</span>' for f in BADGES if x.get(f)]

    media = ""
    if x.get("cover"):
        media = (f'\n{pad}    <a class="log-media" href="{href}" tabindex="-1" aria-hidden="true">'
                 f'<img src="{e(x["cover"])}" alt="" loading="lazy" decoding="async"></a>')
    return (
        f'{pad}<li class="log-row t-{t}{" has-media" if media else ""}" data-type="{t}">\n'
        f'{pad}    <time class="log-date" datetime="{x["date"]}">{d:%b} {d.day}</time>\n'
        f'{pad}    <span class="log-type">{LOG_LABELS[t]}{log_icon(t)}</span>\n'
        f'{pad}    <div class="log-body"><a class="log-title" href="{href}"{target} data-slug="{e(slug)}">{title}</a>{body}</div>\n'
        f'{pad}    <div class="log-meta">{"".join(meta)}</div>{media}\n'
        f'{pad}</li>'
    )


def log_html(entries, indent):
    out, year = [], None
    for x in entries:
        if x["date"][:4] != year:
            year = x["date"][:4]
            out.append(f'{" " * indent}<li class="log-year"><h2>{year}</h2></li>')
        out.append(log_row(x, indent))
    return "\n".join(out)


def view_more(href, indent, label="View more"):
    return f'\n{" " * indent}<p class="view-more"><a href="{href}">{label} →</a></p>'


def ride_html(ride, base, indent):
    e = lambda s: html.escape(s, quote=True)
    pad = " " * indent
    lines = [f'{pad}<a class="ride-item" href="{base}rides/{e(ride["slug"])}.html" data-slug="{e(ride["slug"])}">']
    if ride.get("cover"):
        lines.append(f'{pad}    <img class="ride-thumb" src="{base}{e(ride["cover"])}" alt="" loading="lazy">')
    lines.append(f'{pad}    <div>')
    lines.append(f'{pad}        <span class="post-title">{e(ride["title"])}</span>')
    if ride.get("description"):
        lines.append(f'{pad}        <span class="post-desc">{e(ride["description"])}</span>')
    extras = []
    if ride.get("distanceMi"):
        extras.append(f"{int(ride['distanceMi'] + 0.5)} mi")
    if ride.get("bike"):
        extras.append(e(ride["bike"]))
    meta = f'<time datetime="{ride["date"]}">{pretty_date(ride["date"])}</time>'
    if extras:
        meta += " · " + " · ".join(extras)
    lines.append(f'{pad}        <span class="post-meta">{meta}</span>')
    lines.append(f'{pad}    </div>')
    lines.append(f'{pad}</a>')
    return "\n".join(lines)


def urbex_html(spot, base, indent):
    e = lambda s: html.escape(s, quote=True)
    pad = " " * indent
    lines = [f'{pad}<a class="ride-item urbex-item" href="{base}urbex/{e(spot["slug"])}.html" data-slug="{e(spot["slug"])}">']
    if spot.get("cover"):
        lines.append(f'{pad}    <img class="ride-thumb" src="{base}{e(spot["cover"])}" alt="" loading="lazy">')
    lines.append(f'{pad}    <div>')
    lines.append(f'{pad}        <span class="post-title">{e(spot["title"])}</span>')
    if spot.get("description"):
        lines.append(f'{pad}        <span class="post-desc">{e(spot["description"])}</span>')
    meta = f'<time datetime="{spot["date"]}">{pretty_date(spot["date"])}</time>'
    if spot.get("area"):
        meta += f' · {e(spot["area"])}'
    lines.append(f'{pad}        <span class="post-meta">{meta}</span>')
    lines.append(f'{pad}    </div>')
    lines.append(f'{pad}</a>')
    return "\n".join(lines)


def urbex_tile(spot, base, indent):
    """A cover-photo tile for the homepage gallery."""
    e = lambda s: html.escape(s, quote=True)
    pad = " " * indent
    lines = [f'{pad}<a class="urbex-tile" href="{base}urbex/{e(spot["slug"])}.html" data-slug="{e(spot["slug"])}">']
    if spot.get("cover"):
        lines.append(f'{pad}    <img src="{base}{e(spot["cover"])}" alt="" loading="lazy">')
    for flag in BADGES:
        if spot.get(flag):
            lines.append(f'{pad}    <span class="urbex-badge urbex-{flag}">{flag}</span>')
    lines.append(f'{pad}    <span class="urbex-tile-text"><span class="urbex-tile-title">{e(spot["title"])}</span>'
                 f'<span class="urbex-tile-meta">{pretty_date(spot["date"])}</span></span>')
    lines.append(f'{pad}</a>')
    return "\n".join(lines)


def by_region(urbex):
    """[(region, spots)] with the region of the newest spot first."""
    groups = {}
    for u in urbex:  # already newest first
        groups.setdefault(u.get("region") or u.get("area", "").split(",")[-1].strip() or "Elsewhere", []).append(u)
    return list(groups.items())


def urbex_grouped(urbex, render, base, indent, wrap_cls):
    e = lambda s: html.escape(s, quote=True)
    pad = " " * indent
    out = []
    for region, spots in by_region(urbex):
        out.append(f'{pad}<h3 class="urbex-region">{e(region)}</h3>')
        out.append(f'{pad}<div class="{wrap_cls}">')
        out += [render(u, base, indent + 4) for u in spots]
        out.append(f'{pad}</div>')
    return "\n".join(out)


def fill(text, name, body):
    """Replace what's between <!-- name:start --> and <!-- name:end -->."""
    pattern = re.compile(rf"(<!-- {name}:start -->)(.*?)([ \t]*<!-- {name}:end -->)", re.S)
    if not pattern.search(text):
        raise SystemExit(f"Missing <!-- {name}:start/end --> markers")
    return pattern.sub(lambda m: f"{m.group(1)}\n{body}\n{m.group(3)}", text, count=1)


BADGES = ("demolished", "commercialized")


def sync_urbex_badges(urbex):
    """Labels next to the date on posts flagged e.g. "demolished": true or "commercialized": true."""
    for spot in urbex:
        page = ROOT / "urbex" / f"{spot['slug']}.html"
        if not page.exists():
            continue
        text = page.read_text()
        new = re.sub(r' <span class="urbex-(?:badge urbex-)?(?:demolished|commercialized)">[^<]*</span>', "", text)
        tags = "".join(f' <span class="urbex-badge urbex-{f}">{f}</span>' for f in BADGES if spot.get(f))
        if tags:
            new = re.sub(r'(<p class="ride-meta"><time[^>]*>[^<]*</time>)', lambda m: m.group(1) + tags, new, count=1)
        if new != text:
            page.write_text(new)




def render_lists(posts, rides, urbex, notes, projects):
    index = ROOT / "index.html"
    entries = log_entries(posts, notes, rides, urbex, projects)
    index.write_text(fill(index.read_text(), "log", log_html(entries, 12)))

    posts_index = ROOT / "posts" / "index.html"
    posts_index.write_text(fill(posts_index.read_text(), "posts", "\n".join(post_html(p, 12, "../") for p in posts)))

    wall_index = ROOT / "wall" / "index.html"
    body = "\n".join(note_post(n, 12) for n in notes) or "            <p>No notes on the wall yet.</p>"
    wall_html = fill(wall_index.read_text(), "wall", body)
    wall_index.write_text(wall_html)

    # Each note's own page; drop pages for notes that were deleted from notes.json
    ids = {n["id"] for n in notes}
    for page in (ROOT / "wall").glob("*.html"):
        if page.stem not in ids and page.name != "index.html" and NOTE_PAGE_MARK in page.read_text():
            page.unlink()
    for note in notes:
        (ROOT / "wall" / f'{note["id"]}.html').write_text(note_page(note, wall_html))

    rides_index = ROOT / "rides" / "index.html"
    text = rides_index.read_text()
    body = "\n".join(ride_html(r, "../", 12) for r in rides) or \
        "            <p>No rides posted yet. The bike is probably in the shop.</p>"
    rides_index.write_text(fill(text, "rides", body))

    urbex_index = ROOT / "urbex" / "index.html"
    text = urbex_index.read_text()
    body = urbex_grouped(urbex, urbex_tile, "../", 12, "urbex-grid") or \
        "            <p>Nothing posted yet. Still looking for a way in.</p>"
    urbex_index.write_text(fill(text, "urbex", body))

    projects_index = ROOT / "projects" / "index.html"
    body = "\n".join(project_html(p, 12) for p in projects) or \
        "            <p>Nothing here yet. Still building.</p>"
    projects_index.write_text(fill(projects_index.read_text(), "projects", body))


if __name__ == "__main__":
    posts, rides, urbex = load_entries()
    notes = load_notes()
    projects = load_projects()
    everything = sorted(posts + rides + urbex, key=lambda p: p["date"], reverse=True)
    generate_feed(everything)
    generate_sitemap(posts, rides, urbex, notes, projects)
    render_lists(posts, rides, urbex, notes, projects)
    sync_urbex_badges(urbex)
    print("Generated feed.xml, sitemap.xml and the lists in index.html, posts/, wall/, rides/, urbex/ and projects/")
