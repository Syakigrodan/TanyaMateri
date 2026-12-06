"""Pindahkan gaya berulang dari inline style ke kelas bersama."""
import re
from pathlib import Path

root = Path(r"C:\Users\Legion\tanyamateri-prototype")

for path in sorted(root.glob("*.html")):
    text = path.read_text(encoding="utf-8")
    original = text

    text = re.sub(
        r'<nav class="well" aria-label="Mode belajar" style="[^"]*">',
        '<nav class="well mode-nav" aria-label="Mode belajar">',
        text,
    )
    m = re.search(r'<nav class="well mode-nav".*?</nav>', text, re.S)
    if m:
        block = re.sub(r' style="font-size:var\(--text-sm\);[^"]*"', "", m.group(0))
        text = text[:m.start()] + block + text[m.end():]

    text = text.replace(
        '<p style="font-size:var(--text-xs); color:var(--mu);">',
        '<p class="inline-note">',
    )
    text = text.replace(
        '<span style="font-size:var(--text-xs); color:var(--mu);">',
        '<span class="inline-note">',
    )
    text = text.replace(
        '<p style="margin-top:var(--space-md); font-size:var(--text-xs); color:var(--mu);">',
        '<p class="inline-note" style="margin-top:var(--space-md);">',
    )

    if text != original:
        path.write_text(text, encoding="utf-8")
        print("cleaned", path.name)
