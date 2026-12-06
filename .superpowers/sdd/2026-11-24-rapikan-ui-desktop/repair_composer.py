"""Pindahkan composer dari sidebar ke dalam panel tutor pada 7 halaman."""
import re
from pathlib import Path

root = Path(r"C:\Users\Legion\tanyamateri-prototype")
pages = ["unggah", "ringkasan", "kuis", "kuis-penjelasan", "flashcard", "pustaka", "progres"]

composer = """    <form class="composer" data-chat>
      <label class="visually-hidden" for="pesan-tutor">Tulis pertanyaanmu</label>
      <input class="field" id="pesan-tutor" type="text" autocomplete="off" placeholder="Tulis pertanyaanmu">
      <button class="btn btn--ink" type="submit" aria-label="Kirim"><svg class="i"><use href="#send"/></svg><span class="visually-hidden">Kirim</span></button>
    </form>"""

for name in pages:
    path = root / f"{name}.html"
    text = path.read_text(encoding="utf-8")
    text, n = re.subn(r'\n    <form class="composer" data-chat>.*?</form>\n', "\n", text, count=1, flags=re.S)
    assert n == 1, (name, "remove", n)
    m = re.search(r'(<aside class="tutor"[^>]*>.*?)(\n  </aside>)', text, re.S)
    assert m, (name, "tutor aside")
    text = text[:m.start(2)] + "\n" + composer + text[m.end(2):]
    path.write_text(text, encoding="utf-8")
    print("moved composer", name)
