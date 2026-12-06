from pathlib import Path
import re

root = Path(__file__).resolve().parents[3]
pages = [
    "beranda", "unggah", "ringkasan", "kuis", "kuis-penjelasan", "flashcard",
    "tutor", "pustaka", "pustaka-kosong", "progres", "profil",
]
symbol = '<symbol id="logout" viewBox="0 0 24 24"><path d="M14 5H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h8M15 12h6M18 9l3 3-3 3"/></symbol>\n'
logout = '      <a class="nav-logout" href="index.html" data-logout aria-label="Keluar dari akun"><span class="nav-ico"><svg class="i"><use href="#logout"/></svg></span>Keluar</a>\n'
nav_re = re.compile(r'(<nav class="side-nav".*?)(</nav>)', re.S)

for name in pages:
    path = root / f"{name}.html"
    text = path.read_text(encoding="utf-8")
    text = text.replace('<a class="brand" href="index.html"', '<a class="brand" href="beranda.html"')
    if 'id="logout"' not in text:
        text = text.replace('</defs></svg>', symbol + '</defs></svg>')
    if 'class="nav-logout"' not in text:
        match = nav_re.search(text)
        if not match:
            raise SystemExit(f"{name}: side-nav not found")
        text = nav_re.sub(lambda m: m.group(1) + logout + m.group(2), text, count=1)
    else:
        text = text.replace('class="nav-logout" href="index.html"', 'class="nav-logout" href="index.html" data-logout')
    path.write_text(text, encoding="utf-8")
    print(f"updated {name}.html")
