"""Pemeriksaan statis untuk prototipe file tunggal TanyaMateri.

Kontrak: root hanya berisi index.html yang sama persis dengan file yang
diberikan partner, kecuali satu patch yang disetujui:
`\u2713 Jawabanmu tepat` -> `✓ Jawabanmu tepat` (U+2713 nyata, UTF-8).
Source partner tidak boleh diubah; tanpa aset desain lama; semua target
interaksi internal valid.
"""
import hashlib
import re
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

root = Path(__file__).resolve().parent
source = Path(r"c:\Users\Legion\Downloads\TanyaMateri_UI.html")
index = root / "index.html"
SOURCE_SHA256 = "669d400615ec2228fc9f6be2d40fffdd9bb4ab6349b3921b4d6e6559621316a7"
OLD_BADGE = "\\u2713 Jawabanmu tepat"
NEW_BADGE = "✓ Jawabanmu tepat"
legacy = ["app.css", "base.css", "tokens.css", "app.js"]
screens = {
    "landing", "login", "register", "home", "upload",
    "summary", "flash", "quiz", "profile", "progress",
}
actions = {"google", "logout"}
problems = []

html_files = sorted(root.glob("*.html"))
print(f"Diperiksa {len(html_files)} file HTML.")
if html_files != [index]:
    problems.append(f"root harus berisi tepat satu HTML: index.html -> {[p.name for p in html_files]}")

for name in legacy:
    if (root / name).exists():
        problems.append(f"file lama masih ada: {name}")

if not source.exists():
    problems.append(f"source partner tidak ditemukan: {source}")
elif index.exists():
    src_bytes = source.read_bytes()
    source_hash = hashlib.sha256(src_bytes).hexdigest()
    if source_hash != SOURCE_SHA256:
        problems.append(
            "source partner berubah dari hash yang disetujui "
            f"(actual={source_hash}, expected={SOURCE_SHA256})"
        )
    try:
        src_text = src_bytes.decode("utf-8")
    except UnicodeDecodeError as exc:
        problems.append(f"source partner bukan UTF-8 valid: {exc}")
        src_text = ""

    if src_text:
        old_count = src_text.count(OLD_BADGE)
        if old_count != 1:
            problems.append(f"source harus memuat tepat satu badge literal, ditemukan {old_count}")
        expected_bytes = src_text.replace(OLD_BADGE, NEW_BADGE, 1).encode("utf-8")
        idx_bytes = index.read_bytes()
        if idx_bytes != expected_bytes:
            problems.append(
                "index.html tidak sama dengan source + satu patch yang disetujui "
                f"(expected={hashlib.sha256(expected_bytes).hexdigest()[:12]}, "
                f"index={hashlib.sha256(idx_bytes).hexdigest()[:12]})"
            )

if index.exists():
    try:
        text = index.read_text(encoding="utf-8")
    except UnicodeDecodeError as exc:
        problems.append(f"index.html bukan UTF-8 valid: {exc}")
        text = ""

    if text:
        if text.count(NEW_BADGE) != 1:
            problems.append(f"index.html harus memuat tepat satu badge '✓ Jawabanmu tepat', ditemukan {text.count(NEW_BADGE)}")
        ids = set(re.findall(r'\bid="([^"]+)"', text))

        for required in sorted(screens | {"chat"}):
            if required not in ids:
                problems.append(f"id wajib tidak ada: #{required}")

        for anchor in re.findall(r'\bhref="#([^"]+)"', text):
            if anchor and anchor not in ids:
                problems.append(f"anchor lokal tidak ada -> #{anchor}")

        for value in re.findall(r'\bdata-go="([^"]+)"', text):
            if value not in screens:
                problems.append(f"data-go tidak dikenal -> {value}")

        for value in re.findall(r'\bdata-act="([^"]+)"', text):
            if value not in actions:
                problems.append(f"data-act tidak dikenal -> {value}")

        if not re.search(r"<style\b", text):
            problems.append("style inline tidak ada")
        if not re.search(r"<script\b", text):
            problems.append("script inline tidak ada")

if problems:
    print("\n".join(problems))
    raise SystemExit(1)
print("File tunggal valid: source + satu patch yang disetujui, inventory bersih, semua target internal ditemukan.")
