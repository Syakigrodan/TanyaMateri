# TanyaMateri Logo Icon (C1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Replace the three `#spark` logo usages in `index.html` with the approved C1 stacked-cover mark while keeping the `TanyaMateri` wordmark.

**Architecture:** Define one self-contained SVG symbol with explicit brand fills, then point the header and both auth logos at it. The surrounding `.big` containers become neutral frames instead of colored tiles so the two covers read as the mark itself. No JavaScript or screen structure changes.

**Tech Stack:** Single-file HTML/CSS/SVG, Python `unittest` for source assertions, Playwright via existing `visual_check.py` for regression screenshots.

**Spec:** `docs/superpowers/specs/2026-11-25-tanyamateri-logo-icon-design.md`

## Global Constraints

- Only modify `C:\Users\Legion\tanyamateri-prototype\index.html`.
- Do not modify `C:\Users\Legion\Downloads\TanyaMateri_UI.html`.
- Keep existing copy, routes, interactions, color tokens, and layout outside the logo.
- No `MATERI` text inside the SVG mark.
- Keep `TanyaMateri` wordmark beside the header mark.
- Do not sync FigCraft in this plan; do not commit/push/PR.

## Review Focus

- **Header at 40 px:** the two covers and three white lines must remain distinguishable — pinned by `test_tm_mark_symbol_has_c1_colors_and_three_white_lines` plus screenshot review of `landing-desktop.png`.
- **Auth at 48–56 px:** logo must not be swallowed by a tile — pinned by `test_logo_tiles_are_transparent` plus screenshot review of `login-desktop.png`.
- **Stale symbol:** a leftover `#spark` reference would keep the old sparkle — pinned by `test_spark_symbol_removed` and `test_all_three_logos_use_tm_mark`.
- **Brand drift:** wrong cover colors break the approved C1 decision — pinned by exact `#7966B3`, `#D94B42`, `#A8362F` assertions in `test_tm_mark_symbol_has_c1_colors_and_three_white_lines`.
- **Wordmark loss:** replacing the logo could remove the brand text — pinned by `test_header_wordmark_retained`.

---

### Task 1: Pasang mark C1 di semua logo

**Files:**
- Modify: `index.html:15` (tambah `.mark` sizing)
- Modify: `index.html:126` (`.lg .big`)
- Modify: `index.html:192` (`.logo .big`)
- Modify: `index.html:248` (symbol `#spark` → `#tm-mark`)
- Modify: `index.html:271`, `index.html:305`, `index.html:319` (tiga `<use>`)
- Create: `tests/test_logo_mark.py`

**Interfaces:**
- Consumes: token `#7966B3`, `#D94B42`, `#A8362F`, `#FCF7F2` dari spec; selector `.logo .big`, `.lg .big`, `svg.i`.
- Produces: symbol id `tm-mark`; tiga `<use href="#tm-mark">`; class `.mark`; container logo tanpa tile.

- [x] **Step 1: Tulis test yang gagal di `tests/test_logo_mark.py`**

```python
import re
import unittest
from pathlib import Path

HTML = Path(__file__).resolve().parents[1] / "index.html"
TEXT = HTML.read_text(encoding="utf-8")


class LogoMarkTest(unittest.TestCase):
    def test_spark_symbol_removed(self):
        self.assertNotIn('id="spark"', TEXT)
        self.assertNotIn('href="#spark"', TEXT)

    def test_tm_mark_symbol_has_c1_colors_and_three_white_lines(self):
        symbol = re.search(r'<symbol id="tm-mark".*?</symbol>', TEXT, re.S)
        self.assertIsNotNone(symbol)
        body = symbol.group(0)
        for color in ("#7966B3", "#D94B42", "#A8362F"):
            self.assertIn(color, body)
        self.assertEqual(len(re.findall(r'fill="#fff"', body)), 3)
        self.assertNotIn("MATERI", body)

    def test_all_three_logos_use_tm_mark(self):
        self.assertEqual(TEXT.count('<use href="#tm-mark"/>'), 3)

    def test_logo_tiles_are_transparent(self):
        for selector in (".logo .big", ".lg .big"):
            rule = re.search(re.escape(selector) + r"\{([^}]*)\}", TEXT)
            self.assertIsNotNone(rule)
            self.assertIn("background:transparent", rule.group(1))
            self.assertIn("box-shadow:none", rule.group(1))

    def test_header_wordmark_retained(self):
        self.assertIn('class="logo"', TEXT)
        self.assertIn(">TanyaMateri</div>", TEXT)


if __name__ == "__main__":
    unittest.main()
```

- [x] **Step 2: Jalankan test dan verifikasi RED**

Run: `python -m unittest tests/test_logo_mark.py -v`
Expected: FAIL — `tm-mark` belum ada dan `#spark` masih dipakai.

- [x] **Step 3: Implementasi minimal di `index.html`**

- Ganti symbol `#spark` dengan `<symbol id="tm-mark" viewBox="0 0 46 50">` berisi: bayangan `#A8362F`, sampul belakang `#7966B3` dengan `transform="rotate(7 25 25)"`, sampul depan `#D94B42`, dan tiga `<rect fill="#fff" ... opacity=".95/.8/.6">`.
- Tambahkan `svg.mark{width:38px;height:44px;flex:none}` setelah aturan `svg.i`.
- Ubah `.logo .big` menjadi `width:38px;height:44px;background:transparent;box-shadow:none;...`.
- Ubah `.lg .big` menjadi `width:48px;height:56px;background:transparent;box-shadow:none;...`.
- Ganti ketiga `<svg class="i"...><use href="#spark"/></svg>` dengan `<svg class="mark" aria-hidden="true"><use href="#tm-mark"/></svg>`; pada auth hapus inline `style="width:32px;height:32px"`.

- [x] **Step 4: Jalankan test dan verifikasi GREEN**

Run: `python -m unittest tests/test_logo_mark.py -v`
Expected: PASS — 5 test lulus.

- [x] **Step 5: Jalankan regression visual**

Run: `python visual_check.py`
Expected: PASS — 22 screenshot tertulis, tanpa console error/overflow; buka `screenshots/landing-desktop.png`, `screenshots/login-desktop.png`, dan `screenshots/register-desktop.png` untuk memastikan mark terbaca dan tidak ada tulisan `MATERI` di dalam ikon.

- [x] **Step 6: Laporkan tanpa commit**

Expected: perubahan hanya di `index.html`, `tests/test_logo_mark.py`, spec, dan plan; tidak ada commit/push/PR; FigCraft belum disinkronkan.
