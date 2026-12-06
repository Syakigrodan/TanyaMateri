"""Seragamkan panel tutor: log ber-id, empat quick action, composer di 8 halaman."""
import re
from pathlib import Path

root = Path(r"C:\Users\Legion\tanyamateri-prototype")
standard = ["beranda", "unggah", "ringkasan", "kuis",
            "kuis-penjelasan", "flashcard", "pustaka", "progres"]

quick = """    <div class="tutor__quick">
      <a class="quickbtn" href="ringkasan.html">Ringkas bab ini<span>Topik penting dari materi aktif.</span></a>
      <a class="quickbtn" href="flashcard.html">Flashcard<span>Ulang istilah penting dari materimu.</span></a>
      <a class="quickbtn" href="kuis.html">Kuis<span>Uji pemahaman, dapat penjelasan ulang.</span></a>
      <a class="quickbtn" href="progres.html">Progres<span>Lihat topik yang sudah dikuasai.</span></a>
    </div>"""

composer = """    <form class="composer" data-chat>
      <label class="visually-hidden" for="pesan-tutor">Tulis pertanyaanmu</label>
      <input class="field" id="pesan-tutor" type="text" autocomplete="off" placeholder="Tulis pertanyaanmu">
      <button class="btn btn--ink" type="submit" aria-label="Kirim"><svg class="i"><use href="#send"/></svg><span class="visually-hidden">Kirim</span></button>
    </form>
"""

empty_panel = """  <aside class="tutor" aria-label="Panel tutor">
    <div class="tutor__head"><h2>Tanya tutor</h2></div>
    <div class="notice"><p>Belum ada materi untuk ditanyakan. Unggah satu materi dulu supaya jawaban tutor tetap berasal dari isi materimu.</p></div>
    <div style="margin-top:var(--space-md);"><a class="btn btn--ink" href="unggah.html">Unggah materi</a></div>
  </aside>"""

for name in standard:
    path = root / f"{name}.html"
    text = path.read_text(encoding="utf-8")

    text, n = re.subn(r'<div class="tutor__log">', '<div class="tutor__log" id="chat-log">', text)
    assert n <= 1, (name, "log", n)

    text, n = re.subn(r'<div class="tutor__quick">.*?</div>', quick, text, count=1, flags=re.S)
    assert n == 1, (name, "quick", n)

    if 'class="composer"' not in text:
        text, n = re.subn(r'(  </aside>\n)', composer + r"\1", text, count=1)
        assert n == 1, (name, "composer", n)

    path.write_text(text, encoding="utf-8")
    print("standardized", name)

path = root / "pustaka-kosong.html"
text = path.read_text(encoding="utf-8")
text, n = re.subn(r'  <aside class="tutor".*?</aside>', empty_panel, text, count=1, flags=re.S)
assert n == 1, ("pustaka-kosong", "panel", n)
path.write_text(text, encoding="utf-8")
print("emptied", "pustaka-kosong")

for name in ("index", "login", "tutor", "pustaka-kosong"):
    path = root / f"{name}.html"
    text = path.read_text(encoding="utf-8")
    text, n = re.subn(r'\n\s*<button class="tgl" id="chat-toggle".*?</button>', "", text, count=1)
    assert n == 1, (name, "toggle", n)
    path.write_text(text, encoding="utf-8")
    print("removed toggle", name)
