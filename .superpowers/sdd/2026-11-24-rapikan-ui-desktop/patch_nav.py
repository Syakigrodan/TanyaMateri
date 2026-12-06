"""Sekali jalan: tambah ikon + item Beranda dan perbaiki aria-current rail kiri."""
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
home = '<symbol id="home" viewBox="0 0 24 24"><path d="M3 11 12 4l9 7M5.5 9.5V20h13V9.5"/></symbol>'
beranda = '      <a href="beranda.html"><span class="nav-ico"><svg class="i"><use href="#home"/></svg></span>Beranda</a>\n'

for path in sorted(root.glob("*.html")):
    text = path.read_text(encoding="utf-8")

    if 'id="home"' not in text:
        needle = '\n<symbol id="fl"'
        assert needle in text, path.name
        text = text.replace(needle, "\n" + home + needle, 1)

    nav_match = re.search(r'<nav class="side-nav".*?</nav>', text, re.S)
    assert nav_match, path.name
    block = nav_match.group(0)
    if 'href="beranda.html"' not in block:
        marker = '    <nav class="side-nav" aria-label="Navigasi utama">\n'
        assert marker in text, path.name
        text = text.replace(marker, marker + beranda, 1)
        block = beranda + block

    block = block.replace(' aria-current="page"', "")
    href = current.get(path.stem)
    if href:
        needle = f'<a href="{href}"'
        assert needle in block, (path.name, href)
        block = block.replace(needle, f'<a href="{href}" aria-current="page"', 1)

    text = text[:nav_match.start()] + block + text[nav_match.end():]
    path.write_text(text, encoding="utf-8")
    print("updated", path.name)
