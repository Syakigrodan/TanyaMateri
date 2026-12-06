"""Perbaiki blok side-nav yang rusak dan tulis ulang secara bersih."""
import re
from pathlib import Path

root = Path(r"C:\Users\Legion\tanyamateri-prototype")
current = {
    "beranda": "beranda.html",
    "flashcard": "flashcard.html",
    "kuis": "kuis.html",
    "kuis-penjelasan": "kuis.html",
    "progres": "progres.html",
    "unggah": "unggah.html",
    "pustaka": "pustaka.html",
    "pustaka-kosong": "pustaka.html",
    "ringkasan": "pustaka.html",
}
items = [
    ("beranda.html", "home", "Beranda", False),
    ("pustaka.html", "book", "Materi", False),
    ("flashcard.html", "fl", "Flashcard", False),
    ("kuis.html", "quiz", "Latihan", False),
    ("progres.html", "chart", "Progres", False),
    ("unggah.html", "up", "Unggah materi", True),
]

for path in sorted(root.glob("*.html")):
    text = path.read_text(encoding="utf-8")
    text = re.sub(r'</nav>="[^\n]*\n', "", text)
    text = re.sub(r'^\s*<a href="beranda\.html"[^\n]*Beranda</a>\s*\n', "", text, flags=re.M)

    active = current.get(path.stem)
    lines = ['    <nav class="side-nav" aria-label="Navigasi utama">']
    for href, icon, label, vertical in items:
        mark = ' aria-current="page"' if href == active else ""
        if vertical:
            body = '<span class="nav-ico"><svg class="i"><use href="#up"/></svg></span><span class="up-t">Unggah materi</span>'
        else:
            body = f'<span class="nav-ico"><svg class="i"><use href="#{icon}"/></svg></span>{label}'
        lines.append(f'      <a href="{href}"{mark}>{body}</a>')
    lines.append("    </nav>")
    clean = "\n".join(lines)

    assert text.count('<nav class="side-nav"') == 1, path.name
    text = re.sub(r'<nav class="side-nav".*?</nav>', clean, text, count=1, flags=re.S)
    assert "</nav>=" not in text, path.name
    path.write_text(text, encoding="utf-8")
    print("repaired", path.name)
