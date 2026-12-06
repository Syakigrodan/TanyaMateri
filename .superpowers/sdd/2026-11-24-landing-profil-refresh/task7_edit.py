from pathlib import Path

root = Path(__file__).resolve().parents[3]
old = '<span class="bubble__who">Tutor AI</span>'
new = '<span class="bubble__avatar" aria-hidden="true">T</span><span class="bubble__who">Tutor AI</span>'

for path in sorted(root.glob("*.html")):
    text = path.read_text(encoding="utf-8")
    count = text.count(old)
    if not count:
        continue
    text = text.replace(old, new)
    path.write_text(text, encoding="utf-8")
    print(f"{path.name}: {count} tutor label(s)")
