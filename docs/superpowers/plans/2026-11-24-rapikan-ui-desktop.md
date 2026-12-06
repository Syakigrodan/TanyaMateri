# Rapikan UI Desktop TanyaMateri Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membesarkan desktop TanyaMateri sampai memakai hampir seluruh jendela, merapikan mobile, dan menyelaraskan menu serta fitur simulasi di 12 layar statis.

**Architecture:** Perubahan terpusat pada `app.css`/`tokens.css` untuk tata letak dan tipografi, disusul perbaikan markup nav dan panel tutor di 12 file HTML, lalu penambahan handler kecil di `app.js` untuk perpindahan soal/kartu. Skrip Python yang sudah ada dipakai sebagai test harness; tidak ada framework atau build step baru.

**Tech Stack:** HTML statis, CSS custom properties, JavaScript vanilla, Playwright (via `visual_check.py`, `layout_audit.py`), Python 3 (`verify.py`).

**Spec:** `docs/superpowers/specs/2026-11-24-rapikan-ui-desktop-design.md`

## Global Constraints

- 12 file HTML statis tetap ada; tidak menambah atau menghapus halaman.
- Nama produk **TanyaMateri**; seluruh copy Bahasa Indonesia; data contoh.
- Login, unggah, AI, chat, dan tulisan database tetap simulasi; tidak ada request ke server.
- Font Quicksand; palet UI Lembut tidak diubah.
- Body font minimal 16 px di semua lebar; target sentuh minimal 40 px.
- Dilarang `text-wrap: balance` pada judul display (F3 dismissed).
- Sloplint Hallmark: 0 FAIL, 0 REFLEX, 0 WARN.
- Folder proyek bukan repository git; langkah "commit" diganti dengan verifikasi tersendiri per task.

## Review Focus

1. **Desktop 1920×1080** — shell harus mengisi hampir seluruh viewport tanpa overflow; kartu tetap 4 per baris. Test: Task 1 Step 2.
2. **Mobile 360 px dengan 6 item bottom nav** — tidak boleh overflow horizontal; label tidak boleh lebih kecil dari 11 px. Test: Task 2 Step 2 dan Task 5 Step 2.
3. **`pustaka-kosong.html`** — panel tutor tidak boleh mengaku punya materi aktif atau menyediakan input chat. Test: Task 3 Step 2.
4. **Kirim chat dari panel samping (mis. `beranda.html`)** — harus menambah 2 bubble ke `#chat-log` halaman itu, bukan membuat log kedua. Test: Task 3 Step 2.
5. **Tombol "Soal berikutnya" / "Kartu berikutnya"** — harus mengganti contoh dan memperbarui progres, bukan memuat ulang halaman. Test: Task 4 Step 2.

---

### Task 1: Desktop workspace penuh dan skala tipografi

**Files:**
- Modify: `app.css`
- Modify: `tokens.css`
- Test: `visual_check.py`

**Interfaces:**
- Consumes: struktur `.shell`, `.grid--2/3/4`, `--rail-w`, `--chat-w` yang sudah ada.
- Produces: `.shell` fluid desktop; `.grid--2/3/4` memakai `auto-fit`; override token tipografi desktop; kelas bersama `.mode-nav`, `.inline-note`, `.stack`.

- [ ] **Step 1: Tambah pemeriksaan desktop lebar ke `visual_check.py`**

Tambahkan pass baru dengan viewport `{"width": 1920, "height": 1080}` yang untuk tiap halaman mengukur `document.querySelector('.shell').getBoundingClientRect()` dan menuntut `width >= 1870`, `height >= 1020`, serta `document.documentElement.scrollWidth <= clientWidth + 1`. Simpan screenshot `*-wide.png`. Juga untuk `beranda.html` hitung kolom grid pertama lewat `getComputedStyle(...).gridTemplateColumns.split(' ').length === 4`.

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `python visual_check.py`
Expected: FAIL, melaporkan shell terlalu kecil pada viewport 1920.

- [ ] **Step 3: Ubah kerangka desktop di `app.css` dan `tokens.css`**

Di `app.css`, ganti `.shell` menjadi `width:100%`, `max-width:1920px`, `height:calc(100dvh - var(--space-lg)*2)`, `min-height:640px`, `margin:0 auto` (hapus `max-width:1320px` dan `height:min(900px, …)`). Di `tokens.css`, `--rail-w:104px` dan `--chat-w:380px`. Tambah blok `@media (min-width:761px)` yang: mengubah `.grid--2`, `.grid--3`, `.grid--4` menjadi `repeat(auto-fit, minmax(260px,1fr))`; menaikkan `--text-sm:1rem`, `--text-md:1.0625rem`, `--text-lg:1.25rem`, `--text-xl:1.5rem`, `--text-2xl:2rem`; menambah `body { font-weight:600 }`. Tambah kelas `.mode-nav`, `.inline-note`, `.stack` sesuai Global Constraints (mode-nav link min-height 44 px dan penanda `aria-current` bergaris bawah ungu). Jangan ubah blok `@media (max-width:760px)`.

- [ ] **Step 4: Jalankan test untuk memastikan lolos**

Run: `python visual_check.py`
Expected: PASS untuk pass wide; test interaksi lama tetap lolos.

- [ ] **Step 5: Verifikasi**

Run: `python layout_audit.py`
Expected: `Layout audit clean: body 16px, ...` (body desktop 17 px, mobile 16 px).

---

### Task 2: Navigasi utama dan status halaman aktif

**Files:**
- Modify: 12 file `*.html` di root proyek
- Modify: `app.css`
- Test: `visual_check.py`, `verify.py`

**Interfaces:**
- Consumes: sprite SVG `<symbol>` dan `.side-nav` yang sudah ada.
- Produces: item nav `Beranda` dengan `href="beranda.html"` dan ikon `#home` di semua halaman; `aria-current` per halaman.

- [ ] **Step 1: Tambah pemeriksaan nav ke `visual_check.py`**

Tambah loop yang membuka tiap halaman dan menuntut: jumlah `.side-nav a` minimal 6; `beranda.html` memiliki `.side-nav a[aria-current="page"][href="beranda.html"]`; `flashcard.html` → `flashcard.html`; `kuis.html` dan `kuis-penjelasan.html` → `kuis.html`; `progres.html` → `progres.html`; `pustaka.html`, `pustaka-kosong.html`, `ringkasan.html` → `pustaka.html`; `tutor.html` tidak memiliki `.side-nav a[aria-current]`.

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `python visual_check.py`
Expected: FAIL pada pemeriksaan jumlah item nav.

- [ ] **Step 3: Tambah ikon dan item Beranda di semua HTML**

Pada blok `<svg ...><defs>` tiap file, tambah `<symbol id="home" viewBox="0 0 24 24"><path d="M3 11 12 4l9 7M5.5 9.5V20h13V9.5"/></symbol>`. Di `<nav class="side-nav">`, sisipkan sebagai entri pertama `<a href="beranda.html"><span class="nav-ico"><svg class="i"><use href="#home"/></svg></span>Beranda</a>`. Brand tetap menuju `index.html`.

- [ ] **Step 4: Perbaiki `aria-current` sesuai pemetaan Step 1**

Pindahkan atribut `aria-current="page"` dari `<a href="pustaka.html">` ke `<a href="beranda.html">` di `beranda.html`; dari Materi ke Flashcard di `flashcard.html`; ke Latihan di `kuis.html` dan `kuis-penjelasan.html`; ke Progres di `progres.html`; pertahankan Materi di `pustaka.html`, `pustaka-kosong.html`, `ringkasan.html`; hapus dari rail `tutor.html`. `index.html` dan `login.html` tidak mendapat `aria-current`.

- [ ] **Step 5: Sesuaikan CSS rail**

Di `app.css`, `.side-nav a` menjadi `width:76px`; blok mobile mengubah `.side-nav a` menjadi `flex:1` (tanpa `width`) dan pada `@media (max-width:360px)` `.nav-ico` 40 px serta font-size nav 11 px. Pastikan enam item muat tanpa overflow.

- [ ] **Step 6: Jalankan test**

Run: `python visual_check.py` lalu `python verify.py`
Expected: keduanya PASS.

---

### Task 3: Panel tutor seragam dan tombol tutor yang tidak berguna dihapus

**Files:**
- Modify: `beranda.html`, `unggah.html`, `ringkasan.html`, `kuis.html`, `kuis-penjelasan.html`, `flashcard.html`, `pustaka.html`, `progres.html`, `pustaka-kosong.html`, `index.html`, `login.html`, `tutor.html`
- Modify: `app.js`
- Test: `visual_check.py`, `verify.py`

**Interfaces:**
- Consumes: `.tutor`, `#chat-log`, `data-chat`, `.quickbtn` yang sudah ada.
- Produces: delapan panel standar dengan composer; satu panel keadaan kosong; tidak ada `#chat-toggle` di `index`, `login`, `tutor`, `pustaka-kosong`.

- [ ] **Step 1: Tambah pemeriksaan panel tutor ke `visual_check.py`**

Tambah loop: untuk delapan halaman standar, tuntut `.tutor .composer` tampil, `.tutor #chat-log` ada, dan jumlah `.tutor .quickbtn` tepat 4. Untuk `pustaka-kosong.html`, tuntut `.tutor` memuat teks "Belum ada materi" dan tidak ada `.composer` maupun `#chat-toggle`. Untuk `index`, `login`, `tutor`, tuntut `#chat-toggle` tidak ada. Tambah interaksi: di `beranda.html`, isi `.tutor .composer input` dengan "Apa itu normalisasi?", klik tombol Kirim di panel itu, lalu pastikan `.tutor #chat-log .bubble` bertambah 2 dan jumlah `#chat-log` di halaman tetap 1.

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `python visual_check.py`
Expected: FAIL pada panel tanpa composer.

- [ ] **Step 3: Seragamkan delapan panel standar**

Pada delapan halaman, ganti quick action menjadi empat tautan identik: `Ringkas bab ini` → `ringkasan.html`, `Flashcard` → `flashcard.html`, `Kuis` → `kuis.html`, `Progres` → `progres.html`; masing-masing memakai `<span>` deskripsi tersembunyi yang sama. Pastikan `<div class="tutor__log" id="chat-log">` ada. Tambahkan setelah quick action: `<form class="composer" data-chat>` berisi `<label class="visually-hidden" for="pesan-tutor">`, `<input class="field" id="pesan-tutor" ...>` dan tombol submit `aria-label="Kirim"` memakai ikon `#send`. Teks "materi aktif" dan bubble boleh mengikuti contoh halaman.

- [ ] **Step 4: Tangani halaman khusus**

Di `pustaka-kosong.html`, ganti isi `.tutor` dengan keadaan kosong: judul "Tanya tutor", teks "Belum ada materi untuk ditanyakan.", dan satu tautan ke `unggah.html`; hapus `data-chat`, `id="chat-log"`, dan `#chat-toggle`. Hapus `#chat-toggle` dari `index.html`, `login.html`, dan `tutor.html` (`tutor.html` sudah `shell--solo`).

- [ ] **Step 5: Perkuat handler chat di `app.js`**

Ubah handler `[data-chat]` agar mencari `#chat-log` di dalam form tersebut (`chatForm.closest('.tutor')?.querySelector('#chat-log')` atau `document.getElementById('chat-log')` bila panel tidak ada), menolak input kosong, menambah bubble user + tutor, mengosongkan input, dan menggulir log ke bawah. Pastikan hanya satu handler untuk satu form.

- [ ] **Step 6: Jalankan test**

Run: `python visual_check.py` lalu `python verify.py`
Expected: keduanya PASS; test chat `tutor.html` lama tetap lolos.

---

### Task 4: Perpindahan soal kuis dan kartu flashcard

**Files:**
- Modify: `kuis.html`, `flashcard.html`, `app.js`
- Test: `visual_check.py`, `verify.py`

**Interfaces:**
- Consumes: handler `data-swap` dan pola `hidden` yang sudah ada.
- Produces: ID `soal-1`, `soal-2`, `kuis-progres`, `kuis-progres-bar`, `kartu-1`, `kartu-2`, `fc-progres`, `fc-progres-bar`; atribut `data-next-question` dan `data-next-card`.

- [ ] **Step 1: Tambah pemeriksaan interaksi ke `visual_check.py`**

Tambah: di `kuis.html`, klik opsi B (`#kuis-benar` tampil), klik tombol `data-next-question`, tuntut `#soal-2` tampil, `#soal-1` hidden, dan `#kuis-progres` memiliki `aria-valuenow="2"`; klik `#soal-2` opsi salah dan tuntut `#kuis-penjelasan-2` tampil. Di `flashcard.html`, klik `data-next-card`, tuntut `#kartu-2` tampil, `#kartu-1` hidden, dan `#fc-progres` `aria-valuenow="2"`; klik "Balik kartu" pada kartu 2 dan tuntut `#kartu-2-belakang` tampil.

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `python visual_check.py`
Expected: FAIL karena tombol belum ada.

- [ ] **Step 3: Bangun dua contoh soal di `kuis.html`**

Bungkus soal dan opsi pertama dalam `<div id="soal-1">`, tambah `<div id="soal-2" hidden>` berisi soal kedua (teks dan label opsi berbeda dari soal pertama, misalnya `A 2`, `B 0,5`, `C 1`, `D 1,5` supaya nama tombol di test lama tetap unik) beserta empat opsi dengan `aria-pressed="false"`. Opsi salah memakai `data-show="kuis-penjelasan-2"`, opsi benar memakai `data-show="kuis-benar-2"`; kedua panel harus ada di dalam `#soal-2`. Beri `id="kuis-progres"` pada progress bar beserta `<span id="kuis-progres-bar">`. Ganti tautan "Soal berikutnya" menjadi `<button type="button" class="btn btn--ink" data-next-question>Soal berikutnya</button>`. Pastikan opsi pertama tetap memakai `data-show="kuis-benar"` / `data-show="kuis-penjelasan"` agar test lama lolos.

- [ ] **Step 4: Bangun dua contoh kartu di `flashcard.html`**

Bungkus kartu depan/belakang pertama dalam `<div id="kartu-1">`, tambah `<div id="kartu-2" hidden>` dengan `#kartu-2-depan` dan `#kartu-2-belakang`. Beri `id="fc-progres"` dan `<span id="fc-progres-bar">`. Ganti tautan "Kartu berikutnya" menjadi `<button type="button" class="btn btn--card" data-next-card>Kartu berikutnya</button>`. Tombol "Balik kartu" pertama tetap memakai `data-swap="kartu-depan kartu-belakang"`.

- [ ] **Step 5: Tambah handler di `app.js`**

Tambah dua handler: `[data-next-question]` dan `[data-next-card]`. Keduanya toggles hidden pada pasangan ID, memperbarui `aria-valuenow` dan lebar `<span>` progres, serta mengembalikan ke contoh pertama setelah contoh terakhir. Handler harus memilih elemen di dalam halaman yang sama dan tidak menulis ke localStorage maupun server.

- [ ] **Step 6: Jalankan test**

Run: `python visual_check.py` lalu `python verify.py`
Expected: keduanya PASS.

---

### Task 5: Rapikan inline style dan mobile

**Files:**
- Modify: seluruh `*.html`
- Modify: `app.css`
- Test: `layout_audit.py`, `visual_check.py`

**Interfaces:**
- Consumes: kelas `.mode-nav`, `.inline-note`, `.stack` dari Task 1.
- Produces: markup tanpa inline `font-size` berulang; bottom nav 6 item pas di 360 px.

- [ ] **Step 1: Tambah pemeriksaan ke `visual_check.py`**

Tambah pass 360×780 untuk semua halaman: tidak ada overflow horizontal; setiap `.side-nav a` memiliki tinggi minimal 44 px; computed `font-size` label nav minimal 11 px. Tambah pemeriksaan bahwa tidak ada elemen dengan atribut style berisi `font-size:var(--text-sm)` pada `<a>` di dalam `.well`.

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `python visual_check.py`
Expected: FAIL pada inline style atau nav 360 px.

- [ ] **Step 3: Ganti inline style berulang**

Pada `kuis.html`, `flashcard.html`, `ringkasan.html`, `tutor.html`, dan halaman lain yang memakai `<nav class="well" ... style="display:flex; gap:...">`, ganti menjadi `<nav class="well mode-nav" aria-label="Mode belajar">` dan hapus inline `font-size` pada `<a>` di dalamnya. Untuk paragraf kecil berulang pakai `class="inline-note"`. Untuk grup elemen berurutan pakai `class="stack"`. Biarkan inline style unik (lebar progres, warna khusus) apa adanya.

- [ ] **Step 4: Jalankan test**

Run: `python visual_check.py` lalu `python layout_audit.py`
Expected: keduanya PASS.

---

### Task 6: Verifikasi akhir dan catatan Hallmark

**Files:**
- Modify: `.hallmark/log.json`
- Test: seluruh skrip verifikasi

**Interfaces:**
- Consumes: hasil Task 1–5.
- Produces: entri log Hallmark terbaru; bukti semua pemeriksaan lolos.

- [ ] **Step 1: Jalankan seluruh verifikasi**

Run berurutan: `python verify.py`, `python layout_audit.py`, `python visual_check.py`, lalu `node 'C:\Users\Legion\.config\opencode\skills\hallmark\scripts\sloplint.mjs' . --genre playful --scope app --json`.
Expected: `verify.py` melaporkan 12 file; `layout_audit.py` clean; `visual_check.py` PASS; sloplint 0 FAIL, 0 REFLEX, 0 WARN, 1 DISMISSED (F3).

- [ ] **Step 2: Perbarui log**

Tambah entri di awal `.hallmark/log.json` berisi tanggal, deskripsi perubahan desktop/mobile/navigasi/fitur, dan ringkasan hasil Step 1.

- [ ] **Step 3: Pastikan server preview masih melayani halaman**

Run: `python -m http.server 3000 --bind 127.0.0.1` dari folder proyek bila belum berjalan, lalu cek `http://127.0.0.1:3000/index.html` mengembalikan HTTP 200.

- [ ] **Step 4: Laporkan hasil**

Expected: ringkasan singkat berisi file yang berubah dan hasil verifikasi.
