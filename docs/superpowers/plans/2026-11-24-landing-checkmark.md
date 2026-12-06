# Perbaikan Centang Landing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Badge hero landing menampilkan `✓ Jawabanmu tepat` sebagai karakter UTF-8 nyata, dengan satu-satunya penyimpangan dari source partner yang terdokumentasi dan diuji.

**Architecture:** Satu baris `index.html` diubah dari escape literal menjadi U+2713. `verify.py` tidak lagi menuntut byte-identik dengan source, melainkan menyamakan `index.html` dengan hasil patch tunggal yang dihitung dari source pada runtime. `visual_check.py` mengunci teks badge yang tampil di browser.

**Tech Stack:** Python 3, Playwright (`sync_api`), file HTML statis UTF-8, tanpa framework/build step.

**Spec:** `docs/superpowers/specs/2026-11-24-landing-checkmark-design.md`

## Global Constraints

- Source of truth tetap `c:\Users\Legion\Downloads\TanyaMateri_UI.html` dan **tidak boleh diubah**.
- SHA256 source yang diharapkan: `669D400615EC2228FC9F6BE2D40FFFDD9BB4AB6349B3921B4D6E6559621316A7`.
- Satu-satunya patch yang diizinkan: `\u2713 Jawabanmu tepat` → `✓ Jawabanmu tepat` pada `index.html:285`.
- `✓` harus ditulis sebagai karakter U+2713 nyata dalam file UTF-8, bukan `\u2713` dan bukan entitas HTML.
- Tidak ada perubahan visual lain, tidak ada ikon SVG baru, tidak menyentuh toggle tutor seluler atau sloplint.
- Folder proyek bukan git repo: **tidak ada commit, push, atau PR**; bukti eksekusi ada di output harness, `.hallmark/log.json`, dan ledger manual.
- Harness yang harus hijau: `python verify.py`, `python visual_check.py`, `python layout_audit.py`.
- `visual_check.py` harus menghasilkan tepat 22 PNG dan tanpa console error/overflow.

## Review Focus

- Source partner tidak sengaja diedit → Task 1 menambahkan gate SHA256 source di `verify.py`.
- Ada diff kedua di luar patch yang disetujui → Task 1 membandingkan seluruh byte `index.html` terhadap `source.replace(OLD, NEW, 1)` dan memastikan frasa lama muncul tepat satu kali di source.
- Escape literal masih dirender → Task 1 menambahkan asersi teks badge tepat `✓ Jawabanmu tepat` dan tidak mengandung `\u2713` di `visual_check.py`.
- Encoding salah sehingga centang jadi mojibake → Task 1 membandingkan bytes UTF-8 yang dihitung, Task 2 memverifikasi lewat Playwright.
- Regresi layar/alur lain → Task 2 menjalankan ketiga harness dan memastikan 22 PNG tetap lengkap.

---

### Task 1: Kunci kontrak baru di harness

**Files:**
- Modify: `verify.py:1-71`
- Modify: `visual_check.py:119-127`

**Interfaces:**
- Consumes: source partner UTF-8 yang belum berubah (SHA256 sesuai Global Constraints); selector `#landing .vis .fl:has-text("Jawabanmu tepat")`.
- Produces: `verify.py` yang gagal jika `index.html` bukan hasil patch tunggal; `visual_check.py` yang gagal jika badge tidak memuat U+2713 nyata.

- [ ] **Step 1: Ubah `verify.py` menjadi kontrak "source + satu patch"**

Ganti docstring dan blok perbandingan sehingga memuat konstanta dan logika ini:

```python
SOURCE_SHA256 = "669d400615ec2228fc9f6be2d40fffdd9bb4ab6349b3921b4d6e6559621316a7"
OLD_BADGE = "\\u2713 Jawabanmu tepat"
NEW_BADGE = "✓ Jawabanmu tepat"
```

Dalam cabang `elif index.exists()`: decode `src_bytes` sebagai UTF-8, pastikan `src_text.count(OLD_BADGE) == 1`, hitung `expected_bytes = src_text.replace(OLD_BADGE, NEW_BADGE, 1).encode("utf-8")`, lalu bandingkan `index.read_bytes()` dengan `expected_bytes`. Jika source hash atau byte tidak cocok, tambahkan `problems` dengan hash singkat expected/index. Bungkus `index.read_text(encoding="utf-8")` dengan `try/except UnicodeDecodeError` agar file bukan-UTF-8 dilaporkan sebagai problem, bukan traceback. Ubah pesan akhir menjadi "source + satu patch yang disetujui".

- [ ] **Step 2: Tambahkan asersi badge di `visual_check.py`**

Di bagian gate landing (`# --- Gate: tanpa sesi ... ---`), sebelum `call_go(gate, "home")`, tambahkan:

```python
badge = text_of(gate, '#landing .vis .fl:has-text("Jawabanmu tepat")')
check(
    badge == "✓ Jawabanmu tepat",
    f"landing: badge bukan '✓ Jawabanmu tepat' -> {badge!r}",
)
check("\\u2713" not in badge, "landing: badge masih memuat escape literal \\u2713")
check(
    "\\u2713" not in gate.locator("#landing").inner_text(),
    "landing: teks escape literal masih tampil di halaman",
)
```

- [ ] **Step 3: Jalankan harness untuk membuktikan RED**

Run: `python verify.py`

Expected: FAIL, karena `index.html` masih memuat escape literal sehingga byte tidak sama dengan `expected_bytes`.

Run: `python visual_check.py`

Expected: FAIL dengan tiga problem landing di atas, tetap menulis 22 PNG, tanpa traceback.

### Task 2: Terapkan patch satu baris dan verifikasi penuh

**Files:**
- Modify: `index.html:285`

**Interfaces:**
- Consumes: kontrak `verify.py` dan asersi `visual_check.py` dari Task 1.
- Produces: `index.html` = source + satu patch; 22 screenshot baru yang merender centang.

- [ ] **Step 1: Ganti escape literal dengan U+2713 nyata**

Pada `index.html:285`, ubah hanya teks badge:

```text
\u2713 Jawabanmu tepat
```

menjadi:

```text
✓ Jawabanmu tepat
```

Jangan menyentuh dua kemunculan `\u2713` di dalam script pada baris 604 dan 647.

- [ ] **Step 2: Jalankan ketiga harness**

Run: `python verify.py`

Expected: PASS, satu HTML, inventory bersih, source hash sesuai, `index.html` sama dengan source + patch tunggal.

Run: `python layout_audit.py`

Expected: `Layout audit clean: tidak ada overflow horizontal pada 1280x800 dan 390x844.`

Run: `python visual_check.py`

Expected: PASS, 22 PNG, tanpa console error/overflow, asersi badge hijau.

- [ ] **Step 3: Konfirmasi byte akhir**

Run: `python -c "from pathlib import Path; t=Path('index.html').read_text(encoding='utf-8'); print(t.count('\\u2713 Jawabanmu tepat'), t.count('✓ Jawabanmu tepat'), t.count('\\u2713'))"`

Expected: `0 1 2` — badge lama hilang, badge baru tepat satu, dua escape di script sengaja tetap ada.

### Task 3: Tutup Hallmark dan ledger

**Files:**
- Modify: `.hallmark/log.json`
- Modify: `.superpowers/sdd/2026-11-24-landing-profil-refresh/progress.md`

**Interfaces:**
- Consumes: hasil hijau Task 2 dan hash akhir `index.html` dari `verify.py`.
- Produces: jejak keputusan satu entri Hallmark baru dan catatan ledger manual.

- [ ] **Step 1: Tambah satu entri Hallmark**

Tambahkan entri baru di awal array `.hallmark/log.json` dengan `mode: "revision"`, `depth: "targeted"`, `reference: "docs/superpowers/specs/2026-11-24-landing-checkmark-design.md"`, `prompt` mencatat permintaan mengganti centang literal, dan `verification` merangkum `verify.py` PASS dengan kontrak source + satu patch, `layout_audit` clean, `visual_check` PASS 22 PNG, serta asersi badge hijau. Biarkan 6 entri lama apa adanya.

- [ ] **Step 2: Append ledger**

Tambahkan bagian baru di akhir `progress.md` yang berisi: patch yang disetujui, alasan source tidak diubah, kontrak `verify.py` yang berubah, asersi `visual_check.py`, hasil tiga harness, dan pernyataan eksplisit tidak ada commit/push/PR.

- [ ] **Step 3: Validasi final**

Run: `python -c "import json; from pathlib import Path; d=json.loads(Path('.hallmark/log.json').read_text(encoding='utf-8')); print(len(d), d[0]['mode'])"`

Expected: `7 revision`.

Run ulang `python verify.py`, `python visual_check.py`, `python layout_audit.py`.

Expected: ketiganya PASS; tidak ada file HTML/aset lama tambahan; tidak ada perubahan source.
