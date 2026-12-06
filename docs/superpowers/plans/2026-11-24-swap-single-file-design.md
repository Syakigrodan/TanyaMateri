# Rencana implementasi: ganti seluruh prototipe dengan `TanyaMateri_UI.html`

## Konteks

Spec: `docs/superpowers/specs/2026-11-24-swap-single-file-design.md`.
Partner menolak hasil 14 halaman sebelumnya. Source of truth baru adalah
`c:\Users\Legion\Downloads\TanyaMateri_UI.html` (57.825 byte saat spec ditulis). File itu
disalin apa adanya ke `index.html`; tidak ada redesain, perbaikan linter, atau penambahan fitur.

Folder proyek bukan git repo. Tidak ada commit, branch, push, atau PR. Jejak eksekusi memakai
ledger manual `.superpowers/sdd/2026-11-24-landing-profil-refresh/progress.md` dan entri baru di
`.hallmark/log.json`.

## Pre-flight / kontrak yang sudah diputuskan

- Satu-satunya HTML di root: `index.html`, byte-identik dengan source di Downloads.
- Dihapus: 13 HTML lama + `app.css`, `base.css`, `tokens.css`, `app.js`.
- `localStorage` dipertahankan. Kunci sesi: `tm_session`.
- Layar di dalam file: `landing`, `login`, `register`, `home`, `upload`, `summary`, `flash`,
  `quiz`, `profile`, `progress`, plus panel `#chat`.
- Navigasi global: `go(id)`. `PUB = ['landing','login','register']`; layar lain dialihkan ke
  `login` bila belum ada `user`.
- Gate login: `#lf button.cb`, input `#le` dan `#lp`, error `#lerr`.
- Google login: `[data-act="google"]`. Logout: `[data-act="logout"]`.
- Upload: `#dz`, `#pick`, `#fi`, `#fname`, `#unm`, `#utx`, `#go`, `#upL`.
- Kuis: `#ops button`, `#chk`, `#ex`, `#nxt`, `#qres`, `#qsc`.
- Chat: `#cf`, `#ci`, `#msgs`, `.m.u`, `.m.a`, `#tgl`, `#chat.open`.
- Threshold lama (body 16 px, tap target 44 px, meta weight 500, grid 4 kolom) tidak dipakai.
- `sloplint` hanya laporan informasi; temuan tidak diperbaiki karena akan mengubah file partner.

---

## Task 1 — Tulis ulang tiga harness untuk kontrak file tunggal (RED)

**Files:** `verify.py`, `visual_check.py`, `layout_audit.py`

- [ ] **Step 1: Replace `verify.py`** dengan pemeriksa statis berikut:

  - Konstanta `SOURCE = Path(r"c:\Users\Legion\Downloads\TanyaMateri_UI.html")`,
    `INDEX = ROOT / "index.html"`.
  - Kumpulkan `html_files = sorted(root.glob("*.html"))`. Gagal jika bukan tepat
    `[INDEX]` (artinya file lama masih ada atau `index.html` belum ada).
  - Gagal jika `app.css`, `base.css`, `tokens.css`, atau `app.js` masih ada.
  - Jika `INDEX` ada, bandingkan `INDEX.read_bytes()` dengan `SOURCE.read_bytes()`.
    Beda satu byte pun gagal dengan pesan yang menyebut byte-identik.
  - Dari teks `index.html`, kumpulkan semua `id="..."`. Untuk setiap `href="#id"`,
    `data-go="id"`, dan `data-act="..."`:
    - `href="#id"` harus ada di kumpulan id (ini juga mencakup `<use href="#book">` dll.).
    - `data-go` harus termasuk
      `landing, login, register, home, upload, summary, flash, quiz, profile, progress`.
    - `data-act` hanya boleh `google` atau `logout`.
  - Pastikan ada `<style>` dan `<script>` inline, serta semua id layar di atas ada.
  - Cetak `Diperiksa ...` dan daftar masalah, lalu `raise SystemExit(1)` bila ada masalah.

- [ ] **Step 2: Replace `visual_check.py`** dengan Playwright pass berikut.

  - `INDEX = Path(__file__).resolve().parent / "index.html"`, `URL = INDEX.as_uri()`.
  - `SHOTS = ROOT / "screenshots"`; hapus `*.png` lama saat startup supaya tidak ada screenshot
    dari desain ditolak.
  - `SCREENS = ["landing", "login", "register", "home", "upload", "summary", "flash",
    "quiz", "profile", "progress"]`; `PUBLIC = SCREENS[:3]`.
  - Launch Chromium headless dengan `args=["--allow-file-access-from-files"]`.
  - Helper pencatat error konsol: abaikan hanya
    `Failed to load resource ... net::ERR_...` (font CDN saat offline); `pageerror` selalu gagal.
  - Helper `seed_session(page)`:

    ```python
    page.goto(URL, wait_until="domcontentloaded")
    page.evaluate("localStorage.setItem('tm_session', JSON.stringify({name:'Dewi', email:'dewi@example.com'}))")
    page.reload(wait_until="domcontentloaded")
    ```

    Setelah reload, inisialisasi source otomatis membuka `home`.
  - Helper `open_screen(page, name)`: untuk layar publik, `goto(URL)` lalu
    `page.evaluate("(id) => go(id)", name)`; untuk layar terlindungi, pakai halaman yang sudah
    di-`seed_session`, lalu `go(name)`. Verifikasi tepat satu `#<name>.screen.on`.
  - Screenshot tepat 22 file: `{screen}-desktop.png` dan `{screen}-mobile.png` untuk 10 layar,
    plus `quiz-result-desktop.png` dan `chat-toggle-mobile.png`. Cetak jumlah file PNG di akhir.
  - Di kedua viewport (`1280x800`, `390x844`), untuk setiap layar, evaluasi
    `document.documentElement.scrollWidth > document.documentElement.clientWidth + 1` dan
    catat overflow. Tidak ada pemeriksaan font 16 px / target 44 px.
  - Auth gate: halaman tanpa sesi membuka `landing`; `go('home')` harus berujung di
    `#login.screen.on`.
  - Login email: isi `#le` dengan `dewi@example.com` dan `#lp` dengan `kata sandi 8+`, klik
    `#lf button.cb`, tunggu `#home.screen.on`, cek `localStorage.tm_session` berisi nama `Dewi`.
  - Login invalid: email salah → `#lerr.on` muncul; sandi pendek → `#lerr.on` muncul.
  - Google login: klik `#login [data-act="google"]`, cek sesi nama `Pengguna Google`.
  - Register: buka `#register`, isi `#rn`, `#re`, `#rp`, `#rp2`, centang `#rt`, submit
    `#rf button.cb`, cek sesi nama yang dimasukkan.
  - Upload: buka `#upload`, `set_input_files` payload `{name:"materi.pdf",
    mimeType:"application/pdf", buffer:b"contoh"}` ke `#fi`; cek `#fname` memuat
    `Terpilih: materi.pdf` dan `#unm` terisi `materi`. Klik `#go`, tunggu
    `#summary.screen.on` maksimal 6 detik, cek `#sumT` = `materi`, dan jumlah
    `.shelf .bkw:not(.add)` bertambah satu.
  - Flashcard: buka `#flash`, klik `#fc`, cek `#fs` berubah ke `Artinya`; klik `#fno`, cek
    `#fn` = `Kartu 2 dari 4`.
  - Kuis: buka `#quiz`, ulangi 5 kali: cek `#qn` = `Soal N dari 5`, klik `#ops button` pertama,
    cek `#chk` tidak disabled, klik `#chk`, cek `#ex` punya kelas `on`, klik `#nxt`. Setelah
    loop cek `#qres` terlihat dan `#qsc` cocok `^\d+ dari 5$`. Klik `#qre` dan cek soal 1
    kembali. Simpan `quiz-result-desktop.png` sebelum mengulang.
  - Chat desktop: pada `home` 1280, catat jumlah `.m.u` dan `.m.a`, isi `#ci`, klik `.snd`,
    tunggu ~800 ms, cek masing-masing bertambah satu dan bubble terakhir `.m.a`. Ulangi untuk
    tombol `.sg button` pertama.
  - Chat mobile: pada `home` 390, klik `#tgl`, cek elemen pertama `#chat` punya kelas `open`
    (source menduplikasi id `chat` pada `<symbol>` dan `<aside>`, jadi JS menyasar simbol —
    jangan mengubah source), kirim pesan lewat `#cf`, tunggu balasan, lalu screenshot
    `chat-toggle-mobile.png`. Catat keterbatasan ini di akhir output.
  - Pencarian/filter: pada `home`, isi `#q` dengan `statistika`, cek hanya satu
    `.shelf .bkw:not(.add)` terlihat; kosongkan, klik `.cat` pertama, cek semua materi terlihat.
  - Profil: buka `#profile`, cek `#pnm`, `#pem`, `#pin`, `#pie`; ubah `#pin` menjadi `Dewi S`,
    submit `#pf button.cb`, cek `.uname` ikut berubah.
  - Persistensi & logout: setelah login nyata, reload dan cek `home` masih aktif; klik
    `[data-act="logout"]`, cek `#landing.screen.on` dan `JSON.parse(localStorage.getItem(
    'tm_session'))` falsy.
  - Rail aktif: untuk tiap layar terlindungi, `go(id)` lalu cek `.rn.on` punya `data-go`
    sesuai `nm` di source (`home/upload/summary -> home`, `flash -> flash`, `quiz -> quiz`,
    `progress -> progress`, `profile -> profile`).
  - Akhiri dengan `browser.close()`, cetak problems, dan `raise SystemExit(1)` bila ada.

- [ ] **Step 3: Replace `layout_audit.py`** dengan audit overflow-only.

  - Pakai `SCREENS` dan helper `seed_session`/`open_screen` yang sama seperti `visual_check.py`
    (duplikasi kecil lebih aman daripada import, karena import akan menjalankan seluruh suite).
  - Pra-kontrak minimal: pada index harus ada `#landing.screen`, `#login.screen`, dan
    `#chat`; jika tidak, catat masalah "target single-file missing". Ini bukan threshold layout.
  - Untuk viewport `(1280, 800)` dan `(390, 844)`, buka setiap layar dan catat hanya
    horizontal overflow pada `document.documentElement`.
  - Hapus seluruh logika `bodyFont`, `smallTargets`, `clipped`, `tinyText`, `overlaps`.
  - Cetak `Layout audit clean: ...` jika hanya overflow yang diperiksa dan tidak ada temuan.

- [ ] **Step 4: Jalankan RED dan simpan bukti.**

  ```powershell
  python verify.py
  python visual_check.py
  python layout_audit.py
  ```

  Expected: ketiga perintah gagal pada file lama (byte mismatch, inventory lama, dan/atau
  selector alur baru tidak ada). Catat ringkasan kebiasaannya di ledger, tanpa memperbaiki
  `index.html` lama.

---

## Task 2 — Swap penuh ke file tunggal (GREEN)

**Files:** `index.html`, 13 HTML lama, 4 aset lama, `screenshots/`

- [ ] **Step 1: Salin source byte-for-byte.**

  ```powershell
  Copy-Item -LiteralPath 'c:\Users\Legion\Downloads\TanyaMateri_UI.html' -Destination 'C:\Users\Legion\tanyamateri-prototype\index.html' -Force
  ```

  Jangan membuka, memformat, atau mengubah file hasil salinan. Jangan membuat duplikat bernama
  `TanyaMateri_UI.html` di root.

- [ ] **Step 2: Hapus sisa desain lama.**

  ```powershell
  Remove-Item -LiteralPath @(
    'beranda.html','flashcard.html','galeri.html','kuis-penjelasan.html','kuis.html',
    'login.html','profil.html','progres.html','pustaka-kosong.html','pustaka.html',
    'ringkasan.html','tutor.html','unggah.html',
    'app.css','base.css','tokens.css','app.js'
  )
  ```

  Workdir: `C:\Users\Legion\tanyamateri-prototype`.

- [ ] **Step 3: Jalankan statis dan interaksi.**

  ```powershell
  python verify.py
  python visual_check.py
  python layout_audit.py
  ```

  Expected: `verify.py` PASS dengan 1 HTML; `visual_check.py` PASS, 22 PNG baru, tanpa error
  konsol/overflow/kegagalan alur; `layout_audit.py` clean pada 1280×800 dan 390×844.

- [ ] **Step 4: Jika gagal, perbaiki harness — jangan file partner.**

  Jika assertion baru ternyata salah (misalnya selector salah baca), ubah `verify.py` /
  `visual_check.py` / `layout_audit.py`. Jika `index.html` berubah, hapus dan salin ulang dari
  source. Simpan hash `Get-FileHash` sebelum/sesudah jika perlu membuktikan byte identik.

---

## Task 3 — Tutup jejak kerja dan review akhir

**Files:** `.hallmark/log.json`,
`.superpowers/sdd/2026-11-24-landing-profil-refresh/progress.md`

- [ ] **Step 1: Tambah satu entri Hallmark.**

  Pertahankan 5 entri lama sebagai arsip. Tambahkan entri baru di urutan teratas dengan:
  `mode: "swap"`, `depth: "full"`, `reference: "c:/Users/Legion/Downloads/TanyaMateri_UI.html"`,
  `entry: "single index.html, byte-identical to supplied source"`,
  `prompt` mencatat penolakan desain 14 halaman dan permintaan "ganti itu semua dengan ini",
  `verification` berisi hasil tiga harness + 22 screenshot + sloplint informational, dan
  `review` berisi ringkasan reviewer Task 3.

- [ ] **Step 2: Tutup ledger manual.**

  Tambahkan baris RED Task 1, GREEN Task 2, dan final Task 3 ke
  `.superpowers/sdd/2026-11-24-landing-profil-refresh/progress.md`. Sertakan alasan kenapa
  threshold lama dan sloplint tidak dipakai sebagai gate, serta biaya jika salah (file partner
  berubah). Jangan buat ledger baru.

- [ ] **Step 3: Jalankan sloplint sebagai informasi.**

  Coba perintah `sloplint` yang tersedia di sesi. Jika tidak ada, catat "tidak tersedia" di
  entri Hallmark. Jika ada, simpan ringkasan FAIL/REFLEX/WARN/DISMISSED apa adanya. Jangan
  mengubah `index.html` untuk menurunkan temuan.

- [ ] **Step 4: Satu reviewer fresh-context.**

  Dispatch satu subagent `general` dengan prompt berisi spec, rencana ini, ledger, dan instruksi:
  periksa apakah `index.html` benar-benar identik source, inventory sudah bersih, alur utama
  benar-benar bekerja, dan tidak ada sisa desain lama. Minta findings dengan level
  Critical/Important/Minor. Perbaiki hanya temuan yang nyata (misalnya harness salah atau file
  lama tertinggal); jangan perbaiki estetika source. Untuk temuan "sloplint masih fail",
  jawab bahwa itu sudah disepakati informational.

- [ ] **Step 5: Verifikasi ulang dan selesaikan.**

  Setelah review/fix, jalankan lagi:

  ```powershell
  python verify.py
  python visual_check.py
  python layout_audit.py
  ```

  Luluskan hanya bila ketiganya GREEN dan `index.html` masih byte-identik. Laporkan ke partner
  secara ringkas: satu HTML, 22 screenshot, alur terverifikasi, sloplint informational, tanpa
  commit/PR.

---

## Definition of done

- Root berisi tepat satu file HTML: `index.html`.
- `index.html` byte-identik dengan `c:\Users\Legion\Downloads\TanyaMateri_UI.html`.
- Tidak ada `app.css`, `base.css`, `tokens.css`, `app.js`, atau HTML lain.
- `verify.py`, `visual_check.py`, `layout_audit.py` GREEN.
- 22 screenshot baru di `screenshots/`, tidak ada PNG lama.
- Entri Hallmark baru + ledger ditutup.
- Satu reviewer fresh-context selesai dan finding nyata sudah ditangani.
- Tidak ada commit, push, PR, framework, atau build step.
