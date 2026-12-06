# Landing, alur akun, dan penyegaran layar TanyaMateri — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ubah prototipe 12 layar menjadi produk statis 14 halaman dengan landing publik, alur login/logout simulasi, profil editable, dan tampilan app yang rapi (sampul buku, progres, unggah, chat).

**Architecture:** HTML/CSS/JS statis tanpa build step. `index.html` menjadi landing; halaman galeri lama dipindah ke `galeri.html`; `profil.html` baru. Semua halaman app memakai `shell` yang sama dengan rail tujuh item (termasuk Keluar). `app.js` menangani navigasi simulasi dan update DOM; tidak ada penyimpanan data. Test ada di tiga skrip Python yang sudah ada, bukan framework test terpisah.

**Tech Stack:** HTML, CSS (token di `tokens.css`), JavaScript vanilla (`app.js`), Python + Playwright (`verify.py`, `layout_audit.py`, `visual_check.py`), sloplint Hallmark.

**Spec:** `docs/superpowers/specs/2026-11-24-landing-profil-refresh-design.md`

## Global Constraints

- Nama produk **TanyaMateri**, Bahasa Indonesia, semua data contoh, semua aksi simulasi tanpa server/AI/write nyata.
- 14 file HTML statis; tanpa framework, build step, `localStorage`, atau `sessionStorage`.
- Setiap warna dan font melalui token di `:root`; tidak ada literal warna/`font-family` di luar blok token.
- `overflow-x: clip` pada `html` dan `body`; tidak ada `overflow-x: hidden` atau `100vw`.
- Setiap elemen interaktif punya `:focus-visible`; animasi punya fallback `prefers-reduced-motion`.
- Tidak memakai `text-wrap: balance` pada judul display (F3 dismissed).
- Sloplint: 0 FAIL, 0 REFLEX, 0 WARN, 1 DISMISSED (F3).
- Hallmark log: entri baru di awal array dengan `mode: "redesign"`, `depth: "full"`.
- Tidak ada git repo di folder proyek: langkah "commit" diganti pencatatan progres di `.superpowers/sdd/2026-11-24-landing-profil-refresh/progress.md`.

## Review Focus

- **Anchor landing rusak** (`#cara-kerja`, `#fitur`, `#mulai` tanpa target): `verify.py` harus menolak `href="#id"` yang tidak ada; diuji Task 1.
- **Brand masih menuju galeri setelah `index.html` jadi landing**: Task 2 menegaskan brand app → `beranda.html`, brand publik → `index.html`.
- **Rail tujuh item meluap pada 640 px tinggi dan 360 px lebar**: Task 2 menambah pass 1280×640 dan mengecek semua `.side-nav a` terlihat serta label ≥11 px.
- **Input file tersembunyi tidak bisa dipakai lewat label**: Task 6 mengecek atribut `for`, keterlihatan teks "Pilih file", dan `.upload-file` muncul setelah `set_input_files`.
- **Dua composer / kontainer chat salah sehingga balasan masuk ke log lain**: Task 7 mengecek tepat satu `#chat-log` per halaman dan `data-chat` terikat pada semua composer.

---

### Task 1: Inventaris halaman dan harness verifikasi

**Files:**
- Modify: `verify.py`, `visual_check.py`
- Create: `galeri.html`, `profil.html`, `.superpowers/sdd/2026-11-24-landing-profil-refresh/progress.md`

**Interfaces:**
- Consumes: pola `PAGES` di `visual_check.py:9-12`, glob `*.html` di `verify.py:6`.
- Produces: `PAGES` berisi 14 nama; kategori `SHELL_PAGES`, `APP_NAV_PAGES`, `PUBLIC_PAGES`; `verify.py` menolak anchor lokal yang tidak ada.

- [ ] **Step 1: Tulis test yang gagal di `verify.py`**

Tambah pemeriksaan: untuk setiap `href="#id"`, `id` harus ada di file yang sama. Jalankan `python verify.py`; belum gagal karena belum ada anchor baru — lanjut ke langkah berikutnya dengan test tambahan di `visual_check.py`.

- [ ] **Step 2: Tulis test yang gagal di `visual_check.py`**

Ubah `PAGES` menjadi 14 nama dengan menambah `"galeri"`, `"profil"`. Definisikan `SHELL_PAGES = [p for p in PAGES if p != "index"]`, `APP_NAV_PAGES` = 11 layar app, `PUBLIC_PAGES = ["index", "login", "galeri"]`. Wide-shell assertion hanya untuk `SHELL_PAGES`; nav assertion: 7 item untuk `APP_NAV_PAGES`, 6 untuk `["login", "galeri", "tutor"]`, 0 untuk `index`. Meta-weight check dilewati bila tidak ada `.page-head p, .row-meta`.

- [ ] **Step 3: Jalankan test untuk memastikan gagal**

Run: `python visual_check.py`
Expected: FAIL karena `galeri.html` dan `profil.html` belum ada.

- [ ] **Step 4: Buat `galeri.html`**

Salin isi `index.html` saat ini (11 kartu), ubah judul menjadi "Galeri prototipe · 12 layar", tambah kartu ke-12 "Profil akun" → `profil.html`, tautan "Kembali ke landing" → `index.html`, brand → `index.html`. Pertahankan `shell--solo` dan `site-foot`.

- [ ] **Step 5: Buat `profil.html` kerangka**

`shell` app dengan rail enam item lama, `<main class="main">` berisi `<div class="page-head"><div><h1>Profil akun</h1><p>Perubahan di sini hanya simulasi tampilan.</p></div></div>`, panel tutor standar, dan `#chat-toggle`. Detail form menyusul di Task 8.

- [ ] **Step 6: Jalankan test sampai lulus**

Run: `python verify.py && python visual_check.py`
Expected: PASS untuk inventory 14 halaman (belum ada assertion baru selain kategori).

- [ ] **Step 7: Catat progres**

Tulis entri Task 1 ke `.superpowers/sdd/2026-11-24-landing-profil-refresh/progress.md`.

---

### Task 2: Alur login, logout, brand, dan rail tujuh item

**Files:**
- Modify: `app.js`, `login.html`, `unggah.html`, 11 file HTML app, `visual_check.py`
- Create: tidak ada

**Interfaces:**
- Consumes: `APP_NAV_PAGES` dari Task 1.
- Produces: atribut `data-goto="beranda.html"` pada form login, `data-logout` pada anchor/tombol keluar, simbol `#logout` di sprite, dan konvensi brand per kategori halaman.

- [ ] **Step 1: Tulis test yang gagal di `visual_check.py`**

Tambah blok "account flow":
- `page.goto(url("login"))`, klik `button[type=submit]` di `#panel-masuk`, `page.wait_for_url("**/beranda.html")`.
- Di `beranda.html`, klik `.nav-logout`, `page.wait_for_url("**/index.html")`.
- Untuk setiap `APP_NAV_PAGES`: `.side-nav a` tepat 7, `.nav-logout` tepat 1 dengan `href="index.html"`.
- Untuk `login`/`galeri`/`tutor`: `.nav-logout` 0.
- Brand: `APP_NAV_PAGES` → `beranda.html`; `index`/`login`/`galeri` → `index.html`.
- Tambah pass 1280×640 untuk `APP_NAV_PAGES`: semua `.side-nav a` memiliki `bounding_box` dalam viewport dan label ≥11 px.

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `python visual_check.py`
Expected: FAIL pada account flow / `.nav-logout`.

- [ ] **Step 3: Implementasi handler di `app.js`**

Tambah: `document.querySelectorAll('[data-logout]')` → `event.preventDefault(); window.location.href = 'index.html';`. Tambah handler `[data-goto]`: pada `submit`, `event.preventDefault(); window.location.href = el.getAttribute('data-goto');`. Jangan hapus handler `data-prototype-form` untuk form lain.

- [ ] **Step 4: Implementasi markup login dan tautan publik**

Di `login.html`: lepas `data-prototype-form` dari kedua form, tambah `data-goto="beranda.html"`; ubah `#pesan-masuk`/`#pesan-daftar` jadi `.notice` terlihat dengan teks "Prototipe: tombol ini membuka beranda. Tidak ada akun yang dibuat atau data yang dikirim."; tautan "Kembali ke daftar layar" → "Lihat galeri prototipe" ke `galeri.html`. Di `unggah.html`: tautan "daftar layar" serupa → `galeri.html`. Brand login → `index.html`.

- [ ] **Step 5: Implementasi rail tujuh item dan brand app**

Pada 11 halaman app: tambah simbol `<symbol id="logout">` (ikon pintu/panah keluar) ke sprite; tambah `<a class="nav-logout" href="index.html" data-logout aria-label="Keluar dari akun">…Keluar</a>` sebagai anak terakhir `.side-nav`; ubah brand ke `beranda.html`. Di `galeri.html` brand sudah `index.html`; landing belum dibuat di Task 3.

- [ ] **Step 6: Sesuaikan CSS rail**

Di `app.css`: styling `.side-nav .nav-logout` mengikuti `.side-nav a`, dengan `.nav-logout .nav-ico` memakai `var(--pn2)`; pada desktop tinggi tombol unggah diperkecil menjadi ~132 px agar rail muat di 640 px; pada ≤760 px item menjadi fleksibel seperti item lain.

- [ ] **Step 7: Jalankan test sampai lulus**

Run: `python verify.py && python layout_audit.py && python visual_check.py`
Expected: PASS.

- [ ] **Step 8: Catat progres**

Tulis entri Task 2 ke file progres.

---

### Task 3: Landing publik

**Files:**
- Create: tidak ada
- Modify: `index.html`, `app.css`, `tokens.css` (hanya jika token baru benar-benar diperlukan), `visual_check.py`

**Interfaces:**
- Consumes: komponen `.book-card` belum ada; landing memakai markup sampul sendiri yang nanti dipakai ulang di Task 4 — namun kelas final harus `.book-card`, `.book-card__cover`, `.book-card__foot`.
- Produces: `.landing`, `body.body--landing`, anchor `#cara-kerja`, `#fitur`, `#mulai`.

- [ ] **Step 1: Tulis test yang gagal di `visual_check.py`**

Untuk `index`: tidak ada `.shell`, `.tutor`, atau `#chat-toggle`; ada `.landing`; `.landing h1` mengandung "Materimu"; `#cara-kerja`, `#fitur`, `#mulai` ada dan tidak kosong; tiga `.book-card` di hero; minimal dua CTA menuju `login.html`; tidak ada overflow di 1280/1920/390 px.

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `python visual_check.py`
Expected: FAIL karena `index.html` masih galeri.

- [ ] **Step 3: Implementasi landing**

Tulis ulang `index.html` sesuai spec: header brand + anchor + tombol Masuk; hero dua kolom dengan tiga `.book-card` dan bubble tutor; `#cara-kerja` tiga langkah; `#fitur` empat kartu; CTA band `#mulai`; footer dengan tautan ke `galeri.html`. `body` memakai class `body--landing`. Semua teks sesuai contoh produk, tanpa metrik/testimoni rekaan.

- [ ] **Step 4: Implementasi CSS landing**

Tambah blok `.body--landing`, `.landing`, `.landing__header`, `.landing__hero`, `.landing__stack`, `.landing__steps`, `.landing__features`, `.landing__cta`, `.landing__foot` di `app.css` dengan token existing. Sampul memakai `.book-card` modifier `--red/--purple/--blue`. Transisi hanya `transform`/`box-shadow`; `prefers-reduced-motion` sudah ada di `base.css`.

- [ ] **Step 5: Jalankan test sampai lulus**

Run: `python verify.py && python layout_audit.py && python visual_check.py`
Expected: PASS.

- [ ] **Step 6: Catat progres**

Tulis entri Task 3 ke file progres.

---

### Task 4: Beranda dengan sampul buku

**Files:**
- Modify: `beranda.html`, `app.css`, `visual_check.py`

**Interfaces:**
- Consumes: `.book-card` dari Task 3.
- Produces: empat `.book-card` di beranda dan `.topic-mini` untuk ringkasan progres.

- [ ] **Step 1: Tulis test yang gagal di `visual_check.py`**

Untuk `beranda`: tepat 4 `.book-card`; tiap kartu punya `.book-card__cover` dengan tinggi ≥120 px dan `.book-card__foot`; judul berada di dalam `.book-card__cover`; tidak ada `.subject`; `.main__head .avatar` adalah `<a href="profil.html">`; 4 `.topic-mini` dengan `role="progressbar"` dan `aria-valuenow` berturut-turut `67, 33, 0, 0`.

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `python visual_check.py`
Expected: FAIL.

- [ ] **Step 3: Implementasi markup beranda**

Ganti empat `.subject` materi dengan `.book-card` (kicker + judul di cover, filetag + status di foot). Ganti empat `.subject` progres dengan `.topic-mini` memakai angka di atas. Avatar menjadi anchor ke `profil.html` dengan inisial "R" dan `aria-label="Buka profil Rani"`. Inline style berulang dipindah ke kelas bila memungkinkan.

- [ ] **Step 4: Implementasi CSS**

Tambah/rapikan `.book-card`, `.book-card__cover`, `.book-card__foot`, `.book-card--red/--purple/--blue/--brown`, `.topic-mini` di `app.css` memakai token existing; hapus `.subject` jika tidak dipakai lagi.

- [ ] **Step 5: Jalankan test sampai lulus**

Run: `python verify.py && python layout_audit.py && python visual_check.py`
Expected: PASS.

- [ ] **Step 6: Catat progres**

Tulis entri Task 4 ke file progres.

---

### Task 5: Desain ulang progres

**Files:**
- Modify: `progres.html`, `app.css`, `visual_check.py`

**Interfaces:**
- Consumes: token warna dan `.sheet`, `.progress`, `.badge` yang ada.
- Produces: `.progress-hero`, empat `.topic-card`, dua `.review-card`.

- [ ] **Step 1: Tulis test yang gagal di `visual_check.py`**

Untuk `progres`: tidak ada `.stat`; ada `[role="progressbar"][aria-valuenow="38"][aria-label="Progres belajar"][aria-valuemin="0"][aria-valuemax="100"]`; teks "3 dari 8 topik" muncul; tepat 4 `.topic-card` dan 2 `.review-card`; setiap `.review-card` punya tautan "Latih lagi".

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `python visual_check.py`
Expected: FAIL.

- [ ] **Step 3: Implementasi markup progres**

Ganti tiga `.stat` dengan `.progress-hero` berisi ring `conic-gradient` (warna dari token) dan legenda 3 keadaan. Ganti daftar lama dengan "Peta topik" berisi 4 `.topic-card` (progress tersegmen) dan "Perlu diulang" berisi 2 `.review-card`. Samakan angka: 8 topik, 3 dikuasai, 2 diulang, 3 baru.

- [ ] **Step 4: Implementasi CSS**

Tambah `.progress-hero`, `.progress-ring`, `.progress-legend`, `.topic-card`, `.topic-segments`, `.review-card` di `app.css` memakai token; pastikan ring tetap punya teks tengah yang bisa dibaca.

- [ ] **Step 5: Jalankan test sampai lulus**

Run: `python verify.py && python layout_audit.py && python visual_check.py`
Expected: PASS.

- [ ] **Step 6: Catat progres**

Tulis entri Task 5 ke file progres.

---

### Task 6: Dropzone unggah yang jelas

**Files:**
- Modify: `unggah.html`, `app.css`, `app.js`, `visual_check.py`

**Interfaces:**
- Consumes: handler `data-simulate` yang ada di `app.js:90-103`.
- Produces: `<label class="dropzone" for="file-materi">`, `#file-materi` dengan class `visually-hidden`, `.upload-file`, tombol "Unggah materi".

- [ ] **Step 1: Tulis test yang gagal di `visual_check.py`**

Untuk `unggah`: `.dropzone` adalah `<label>` dengan `for="file-materi"`; teks "Pilih file" terlihat di dalam label dan bukan `<button>`; `#file-materi` ada dan memiliki kelas `visually-hidden`; ada tombol dengan teks "Unggah materi"; setelah `locator('#file-materi').set_input_files(str(ROOT / 'tokens.css'))`, elemen `.upload-file` terlihat dan memuat "tokens.css".

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `python visual_check.py`
Expected: FAIL.

- [ ] **Step 3: Implementasi markup dan CSS**

Bungkus dropzone dengan `<label class="dropzone" for="file-materi">`, judul "Tarik file ke sini", sub "atau pilih dari perangkat", `<span class="btn" aria-hidden="true">Pilih file</span>`. Input memakai `class="visually-hidden"`. Tambah `.upload-file` tersembunyi, format chips, dan kolom kanan tiga langkah. Tombol utama berlabel "Unggah materi" tetap `data-simulate`.

- [ ] **Step 4: Implementasi handler nama file di `app.js`**

Tambah: untuk `[data-file-name]` (input file), pada `change`, elemennya adalah `.upload-file` dan teksnya menjadi nama file yang dipilih; kosongkan bila tidak ada file.

- [ ] **Step 5: Jalankan test sampai lulus**

Run: `python verify.py && python layout_audit.py && python visual_check.py`
Expected: PASS. Pastikan tombol "Contoh pesan gagal" lama masih lulus.

- [ ] **Step 6: Catat progres**

Tulis entri Task 6 ke file progres.

---

### Task 7: Chat AI yang konsisten

**Files:**
- Modify: `tutor.html`, `app.css`, `app.js`, 9 file HTML panel tutor, `visual_check.py`

**Interfaces:**
- Consumes: `.bubble`, `.tutor__meta`, `.tutor__quick`, `.composer` yang ada.
- Produces: `.chat-room` di `tutor.html`; label "Tutor AI" + inisial dekoratif "T"; satu `#chat-log` per halaman.

- [ ] **Step 1: Tulis test yang gagal di `visual_check.py`**

- `tutor.html`: ada `.chat-room`, tidak ada `.chat` lama, tepat satu `#chat-log`, `.tutor__meta`, `.tutor__quick` dengan 4 quick action, `#pesan-tutor`, tombol "Kirim".
- Klik "Kirim" setelah mengisi `#pesan-tutor` → 2 bubble baru; bubble terakhir memuat "Tutor AI"; empty submit tidak menambah bubble.
- Untuk `APP_NAV_PAGES` dengan panel: tepat satu `#chat-log`; `.bubble--tutor` memuat "Tutor AI"; inisial dekoratif punya `aria-hidden="true"`.
- `profil` termasuk `tutor_pages` dengan materi aktif "Distribusi normal".

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `python visual_check.py`
Expected: FAIL.

- [ ] **Step 3: Implementasi panel tutor**

Pada 8 halaman + profil: rapikan `.tutor__head`, `.tutor__meta`, quick action 2×2, dan composer. Tambah inisial dekoratif `<span class="bubble__avatar" aria-hidden="true">T</span>` pada bubble tutor statis; label `.bubble__who` tetap "Tutor AI". `pustaka-kosong` tetap empty state tanpa composer/toggle.

- [ ] **Step 4: Implementasi `.chat-room` di `tutor.html`**

Ganti `.chat` dengan `.chat-room`; susun ulang memakai `.tutor__meta`, `.tutor__log`, `.tutor__quick`, `.composer` dengan `id="chat-log"` tunggal. Pertahankan mode nav dan page-head.

- [ ] **Step 5: Implementasi binding composer di `app.js`**

Ubah `var chatForm = document.querySelector('[data-chat]')` menjadi loop `querySelectorAll('[data-chat]').forEach(...)`; cari kontainer terdekat dengan `form.closest('.tutor, .chat-room')` sebelum fallback `#chat-log`. Balasan memakai label "Tutor AI" dan inisial dekoratif yang sama. Empty submit tetap tidak menambah bubble.

- [ ] **Step 6: Jalankan test sampai lulus**

Run: `python verify.py && python layout_audit.py && python visual_check.py`
Expected: PASS.

- [ ] **Step 7: Catat progres**

Tulis entri Task 7 ke file progres.

---

### Task 8: Halaman profil dengan edit informasi

**Files:**
- Modify: `profil.html`, `app.css`, `app.js`, `visual_check.py`

**Interfaces:**
- Consumes: `data-prototype-form` handler di `app.js:105-111`; `data-logout` dari Task 2.
- Produces: `#pesan-profil`, `#pesan-sandi`, tombol "Simpan perubahan", atribut `data-avatar-initial`.

- [ ] **Step 1: Tulis test yang gagal di `visual_check.py`**

Untuk `profil`: ada kartu "Informasi pribadi" dengan field Nama lengkap, Nama tampilan, Email; tombol "Ubah kata sandi" dengan `data-show="pesan-sandi"`; klik tombol itu membuat `#pesan-sandi` terlihat; isi Nama tampilan dengan "Dewi" lalu klik "Simpan perubahan" membuat `#pesan-profil` terlihat dan `[data-avatar-initial]` menjadi "D"; tombol "Keluar dari akun" ada dengan `data-logout`; klik itu kembali ke `index.html`.

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `python visual_check.py`
Expected: FAIL.

- [ ] **Step 3: Implementasi markup profil**

Lengkapi `profil.html`: kartu form dengan `data-prototype-form="pesan-profil"`, `<p id="pesan-profil" class="notice" hidden>`, tombol "Ubah kata sandi" `data-show="pesan-sandi"`, `<p id="pesan-sandi" class="notice" hidden>`, avatar dengan `data-avatar-initial="R"`, dan kartu "Akun ini" dengan tombol "Keluar dari akun" `data-logout`.

- [ ] **Step 4: Implementasi handler inisial di `app.js`**

Tambah: pada `input` dari field Nama tampilan, elemen `[data-avatar-initial]` di halaman yang sama menampilkan huruf pertama (trim, uppercase, fallback "R") dan `aria-label`-nya diperbarui. Tidak menyimpan nilai ke storage atau halaman lain.

- [ ] **Step 5: Jalankan test sampai lulus**

Run: `python verify.py && python layout_audit.py && python visual_check.py`
Expected: PASS.

- [ ] **Step 6: Catat progres**

Tulis entri Task 8 ke file progres.

---

### Task 9: Hallmark ledger dan verifikasi akhir

**Files:**
- Modify: `.hallmark/log.json`, header komentar di `app.css`, file progres

**Interfaces:**
- Consumes: semua task sebelumnya.
- Produces: 5 entri log Hallmark, verifikasi hijau, dan laporan akhir.

- [ ] **Step 1: Perbarui header Hallmark di `app.css`**

Tambah header baru untuk shape "landing + app screen", genre playful, theme lembut, fingerprint baru, waived 39b, dismissed F3. Pertahankan header lama sebagai riwayat bila perlu.

- [ ] **Step 2: Tambah entri log**

Tambah entri baru di awal array `.hallmark/log.json` dengan `mode: "redesign"`, `depth: "full"`, `reference` ke design doc, `verification` diisi setelah langkah 3, dan `sections` mencakup landing, galeri, login, beranda, unggah, ringkasan, kuis, reteach, flashcard, tutor, pustaka, empty, progres, profil.

- [ ] **Step 3: Jalankan suite lengkap**

Run:
```powershell
python verify.py
python layout_audit.py
python visual_check.py
node 'C:\Users\Legion\.config\opencode\skills\hallmark\scripts\sloplint.mjs' . --genre playful --scope app --json
python -c "import json,pathlib; print(len(json.loads(pathlib.Path('.hallmark/log.json').read_text(encoding='utf-8'))))"
```
Expected: verify PASS 14 file; layout clean; visual PASS dengan 42 screenshot + alur baru; sloplint 0 FAIL/0 REFLEX/0 WARN/1 DISMISSED; log 5 entri.

- [ ] **Step 4: Review akhir dengan subagent fresh-context**

Minta subagent `general` meninjau seluruh working tree terhadap spec dan mencari Critical/Important issues. Perbaiki temuan, jalankan ulang suite, lalu catat hasilnya.

- [ ] **Step 5: Tutup progres**

Tulis ringkasan akhir ke file progres dan laporkan ke partner.
