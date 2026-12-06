# Landing, alur akun, dan penyegaran layar TanyaMateri — desain

Tanggal: 2026-11-24 · Status: menunggu persetujuan

## Intent dan why

Partner ingin prototipe ini terasa seperti aplikasi jadi, bukan kumpulan layar demo. Saat ini preview langsung membuka galeri 11 kartu layar, form login hanya memunculkan pesan "belum terhubung", tidak ada tombol keluar, chat full-page berbeda gaya dengan panel tutor, kartu materi masih kotak dengan "gambar" cover di dalamnya, progres memakai tiga statistik datar, dan unggah masih menampilkan input file mentah. Tidak ada halaman profil. Partner memilih **Arah 1**: `index.html` menjadi landing publik, galeri dipindah, dan halaman profil ditambahkan.

## Goals

- Landing publik menjelaskan TanyaMateri (hero, cara kerja, fitur, CTA) dengan arah visual Lembut yang lebih berani, tanpa data palsu.
- Alur akun lengkap sebagai simulasi navigasi: landing → login → beranda → keluar → landing.
- Logout mudah ditemukan di setiap layar setelah masuk, termasuk di bottom nav seluler.
- Beranda menampilkan materi sebagai **sampul buku** utuh, bukan kotak dengan strip cover.
- Progres didesain ulang sebagai ringkasan visual + peta topik + daftar pengulangan yang mudah dibaca.
- Unggah punya dropzone jelas, pilih file yang terlihat, dan CTA utama yang tidak ambigu.
- Chat AI (panel samping dan halaman penuh) memakai satu bahasa visual: identitas materi, bubble, quick action, composer.
- Halaman profil menampilkan dan mengedit informasi akun (simulasi) serta menyediakan jalur keluar.
- Galeri 12 layar tetap ada untuk presentasi, tapi tidak lagi menjadi halaman depan.
- 14 halaman tetap lolos `verify.py`, `layout_audit.py`, `visual_check.py`, dan sloplint Hallmark.

## Non-goals

- Tidak menghubungkan ke backend, Supabase, AI nyata, unggah nyata, atau penyimpanan data (termasuk `localStorage`/`sessionStorage`).
- Tidak menambah framework, build step, atau pustaka UI baru.
- Tidak mengganti nama produk, Bahasa Indonesia, data contoh, atau status "prototipe tampilan".
- Tidak memakai foto, testimoni, logo klien, metrik hasil, atau studi kasus rekaan.
- Tidak memakai `text-wrap: balance` pada judul display (F3 tetap dismissed).
- Drag-and-drop file hanya berupa salinan; tidak ada handler `drop` nyata.

## Anti-goals

- Landing menjadi template generik dengan tiga kartu "fitur" tanpa cerita produk.
- Rail kiri sesak atau bottom nav seluler melewati lebar 360 px.
- Sampul buku hanya berubah warna tapi tetap terlihat seperti kartu biasa.
- Chat full-page dan panel tutor terasa seperti dua produk berbeda.
- Tombol "Masuk" hanya memunculkan pesan tanpa perpindahan halaman.
- Form profil terlihat seperti benar-benar menyimpan data.

## Constraints

- HTML/CSS/JS statis: 14 file HTML + `tokens.css`, `base.css`, `app.css`, `app.js`.
- Semua warna dan font melalui token di `:root`; tidak ada literal warna/`font-family` di luar blok token.
- `overflow-x: clip` pada `html` dan `body`; tidak ada `overflow-x: hidden` atau `100vw`.
- Setiap elemen interaktif punya `:focus-visible`; animasi punya fallback `prefers-reduced-motion`.
- Skrip existing: `verify.py` (auto-glob `*.html`), `layout_audit.py` (auto-glob `*.html`), `visual_check.py` (daftar `PAGES` eksplisit), sloplint Hallmark.
- Preview: `http://127.0.0.1:3000/index.html`; file dibuka juga lewat `file://` oleh Playwright.

## Keputusan arsitektur (Arah 1, dipilih partner)

| File | Peran | Brand menuju |
| --- | --- | --- |
| `index.html` | Landing publik, halaman depan preview | `index.html` |
| `login.html` | Masuk/daftar simulasi | `index.html` |
| `galeri.html` | 12 kartu layar presentasi (11 lama + profil) | `index.html` |
| `beranda.html` + 9 layar app lain | Workspace setelah masuk | `beranda.html` |
| `profil.html` | Informasi akun + edit (simulasi) | `beranda.html` |

Jumlah file HTML: 12 → 14. Galeri mempertahankan 11 kartu lama dan menambah kartu ke-12 "Profil akun" → `profil.html`, supaya klaim "12 layar" benar.

## Keputusan desain per halaman

### Landing (`index.html`)

Satu ide: **"Materimu jadi mudah dipahami."** Susunan:

1. Header ringan: brand lengkap (mark + nama), tautan anchor "Cara kerja", "Fitur", dan tombol "Masuk" → `login.html`.
2. Hero dua kolom di desktop, satu kolom di seluler. Kiri: eyebrow kecil, judul display, paragraf nilai produk, CTA utama "Mulai sekarang" → `login.html`, CTA sekunder "Lihat cara kerja" → `#cara-kerja`. Kanan: komposisi tiga sampul buku miring (CSS murni, memakai komponen sampul yang sama dengan beranda) + bubble tutor mengambang berisi contoh pertanyaan. Tidak ada metrik rekaan.
3. `#cara-kerja`: tiga langkah bernomor — Unggah materi, Tanya & minta ringkasan, Latih & pantau topik.
4. `#fitur`: empat kartu — Ringkasan per topik, Tutor yang mengikuti materi, Kuis + penjelasan ulang, Progres lintas materi.
5. CTA band: "Siap lanjut belajar?" + tombol "Masuk ke TanyaMateri" dan catatan prototipe data contoh.
6. Footer: brand, catatan simulasi, tautan "Galeri 12 layar" → `galeri.html`.

Landing berada di luar `.shell`; memakai wrapper `.landing` dan `body.body--landing` dengan padding 0. Semua warna/hero berasal dari token yang sudah ada (`--fr`, `--pn`, `--pul`, `--cl`, `--pu`, `--co`, `--te`). Anchor `#cara-kerja`, `#fitur`, dan `#mulai` harus memiliki target `id` di halaman yang sama; `verify.py` diperluas untuk memeriksa anchor lokal.

### Login (`login.html`)

- Tetap `shell--solo`, tab Masuk/Daftar dipertahankan (`data-tab="akun"`).
- Kedua form **navigasi ke `beranda.html`** sebagai simulasi. `data-prototype-form` dilepas dari form login; atribut baru `data-goto="beranda.html"` ditambahkan, dan `app.js` menangani klik submit dengan `window.location.href`.
- `#pesan-masuk` / `#pesan-daftar` menjadi `.notice` statis yang terlihat: "Prototipe: tombol ini membuka beranda. Tidak ada akun yang dibuat atau data yang dikirim."
- Tautan lama "Kembali ke daftar layar" → diganti "Lihat galeri prototipe" → `galeri.html`. Tautan serupa di `unggah.html` juga diarahkan ke `galeri.html`.
- Brand → `index.html`; tidak ada tombol keluar karena belum masuk. Tidak ada `.tutor`, `#chat-toggle`, atau `.side-nav` item ke-7.

### Galeri (`galeri.html`)

- Salinan dari `index.html` lama: 11 kartu + kartu baru "Profil akun", dengan `shell--solo`.
- Tambah breadcrumb/tautan "Kembali ke landing" → `index.html`; brand → `index.html`.
- Judul halaman: "Galeri prototipe · 12 layar".

### Keluar / logout

- Simbol `#logout` baru di sprite SVG semua halaman app.
- 11 layar app (beranda, unggah, ringkasan, kuis, kuis-penjelasan, flashcard, tutor, pustaka, pustaka-kosong, progres, profil) mendapat item ke-7 di dalam `.side-nav` berupa **`<a class="nav-logout" href="index.html" data-logout>`** dengan teks "Keluar" dan `aria-label="Keluar dari akun"`. Memakai `<a>` supaya tetap terhitung sebagai item nav oleh `visual_check.py` dan bekerja tanpa JS.
- Desktop: tombol berada di bawah tombol unggah yang vertikal; tinggi tombol unggah disesuaikan (~132 px) agar rail muat pada `min-height: 640px`. Seluler: otomatis menjadi item ketujuh bottom nav; pada 360 px ikon 40 px dan label 11 px.
- `app.js`: handler `[data-logout]` menetapkan `window.location.href = 'index.html'`; `<a>` sudah punya `href` yang sama sebagai fallback tanpa scripting. Tidak ada modal konfirmasi.
- `profil.html` juga punya tombol sekunder "Keluar dari akun" dengan `data-logout` yang sama.
- Landing, login, dan galeri tidak memiliki tombol keluar.

### Beranda: kartu sampul buku

- Ganti `.subject` menjadi `.book-card`: `<a>` dengan `.book-card__cover` berwarna penuh (tinggi tetap, spine kiri via `box-shadow`/inset), kicker format dan judul **di dalam cover**, serta `.book-card__foot` putih di bawah berisi filetag + status.
- Empat kartu contoh tetap menuju target lama (`ringkasan.html`, `pustaka-kosong.html`). Pewarnaan memakai modifier kelas `--red`, `--purple`, `--blue`, `--brown` (bukan `:nth-child`, karena komponen dipakai ulang di landing).
- Bagian progres di beranda memakai `.topic-mini` (versi ringkas dari peta topik baru), bukan sampul buku. Angka contoh disamakan dengan halaman progres: Normalisasi 2/3 topik, Distribusi normal 1/3, Penjadwalan dan Jurnal Umum belum dilatih; ringkasan "3 dari 8 topik dikuasai".
- Avatar di `.main__head` menjadi `<a href="profil.html" aria-label="Buka profil Rani">` dengan inisial "R" statis di beranda.

### Progres (`progres.html`)

- Hapus tiga `.stat` datar. Ganti dengan `.progress-hero`: judul, ring `conic-gradient` (token warna) dengan `role="progressbar"`, `aria-label="Progres belajar"`, `aria-valuemin="0"`, `aria-valuemax="100"`, `aria-valuenow="38"` untuk contoh "3 dari 8 topik dikuasai", serta legenda tiga keadaan (dikuasai / perlu diulang / baru).
- "Peta topik": empat `.topic-card` dengan progress tersegmen (tiga warna token), jumlah topik, dan tautan ke `progres.html`/`kuis.html`.
- "Perlu diulang": dua `.review-card` dengan alasan singkat dan CTA "Latih lagi".
- Angka contoh koheren: 8 topik total, 3 dikuasai, 2 perlu diulang, 3 baru dipelajari; tidak ada lagi "4 materi diproses".

### Unggah (`unggah.html`)

- Dropzone menjadi `<label class="dropzone" for="file-materi">` dengan ikon, judul "Tarik file ke sini", sub "atau pilih dari perangkat", dan `<span class="btn" aria-hidden="true">Pilih file</span>` (span, bukan `<button>`, agar klik label membuka picker). `<input id="file-materi" class="visually-hidden" type="file">` tetap dapat difokus.
- Nama file terpilih ditampilkan di `.upload-file` oleh `app.js` (`data-file-name`).
- Daftar format menjadi chip `.filetag` di bawah dropzone.
- Kolom kanan: "Apa yang terjadi setelah unggah" tiga langkah ringkas. Tombol utama `.btn--ink` berlabel jelas "Unggah materi" (`data-simulate`); tombol "Contoh pesan gagal" dipertahankan untuk verifikasi.
- Status memproses/selesai/gagal memakai `.notice` / `.error-box` yang sama seperti sekarang.

### Chat AI

- Panel tutor hadir di 8 halaman dengan composer (beranda, unggah, ringkasan, kuis, kuis-penjelasan, flashcard, pustaka, progres) **+ profil**, semuanya punya `#chat-toggle` di luar panel untuk drawer seluler. `pustaka-kosong.html` memakai empty state tanpa composer dan tanpa toggle. `tutor.html`, `login.html`, `galeri.html`, dan landing tidak punya toggle.
- Panel: header "Tanya tutor" + status chip; `.tutor__meta` ringkas berisi materi aktif + batas jawaban; log memakai `.bubble` dengan inisial "T" dekoratif (`aria-hidden="true"`) dan label teks "Tutor AI" di `.bubble__who`; quick action 2×2 grid; composer melekat di bawah dengan tombol ber-`aria-label="Kirim"`.
- `tutor.html`: tetap `shell--solo`; kelas `.chat` lama dihapus. Isi utama disusun ulang sebagai `.chat-room` yang memakai komponen identik (`.tutor__meta`, `.tutor__log`, `.tutor__quick`, `.composer`) dengan `id="chat-log"` tunggal. Mode nav Ringkasan/Kuis/Flashcard/Tanya tutor tetap ada di atas.
- `app.js`: handler `data-chat` diubah ke `querySelectorAll(...).forEach`, mencari kontainer terdekat (`.tutor, .chat-room`) sebelum fallback global; balasan simulasi memakai label "Tutor AI" dan inisial dekoratif yang sama; log di-scroll ke bawah. Empty submit tidak menambah bubble.
- Kontrak materi aktif tetap: "Distribusi normal" untuk beranda/ringkasan/kuis/kuis-penjelasan/flashcard/progres/profil, "Normalisasi" untuk unggah/pustaka.

### Profil (`profil.html`)

- `shell` app biasa (rail 7 item + panel tutor + toggle). Tidak ada `aria-current` di rail; avatar menandakan lokasi.
- Head: "Profil akun" + sub "Perubahan di sini hanya simulasi tampilan."
- Kartu 1 "Informasi pribadi": field Nama lengkap, Nama tampilan, Email, dan kata sandi dengan tombol "Ubah kata sandi" (`data-show="pesan-sandi"` + `<p id="pesan-sandi" class="notice" hidden>`). Tombol "Simpan perubahan" memakai `data-prototype-form="pesan-profil"` dengan `<p id="pesan-profil" class="notice" hidden>`.
- `app.js`: saat Nama tampilan diketik, inisial avatar **di halaman profil saja** diperbarui (`data-avatar-initial`) dan `aria-label`-nya ikut; tidak ada penyimpanan lintas halaman. Beranda tetap menampilkan contoh "R"/"Rani".
- Kartu 2 "Akun ini": ringkasan "Masuk sebagai Rani" + tombol "Keluar dari akun" (`data-logout`) dan catatan tidak ada data yang dikirim.

## Konsekuensi lintas halaman

- Semua brand app → `beranda.html`; brand landing/login/galeri → `index.html`.
- Sprite SVG ditambah `#logout`; halaman yang memakai ikon harus punya simbol yang dipakai.
- `app.css` diberi header Hallmark baru; blok CSS baru: `.landing*`, `.book-card*`, `.topic*`, `.progress-hero*`, `.review-card*`, `.upload*`, `.chat-room*`, `.nav-logout`, `.body--landing`.
- `tokens.css` hanya berubah jika benar-benar butuh token baru; utamakan token existing.
- `.hallmark/log.json` mendapat entri baru **di awal array** dengan `mode: "redesign"`, `depth: "full"` (mode `expansion` tidak diterima theme tool), `fingerprint` mencakup landing + alur akun + book cover + profil.

## Kontrak selector untuk test

- `visual_check.py`: `PAGES` = 14 nama (`galeri`, `profil` ditambahkan). Kategori:
  - `SHELL_PAGES` = semua kecuali `index` (landing); wide-shell assertion dilewati hanya untuk `index`.
  - `APP_NAV_PAGES` = 11 layar app dengan 7 item `.side-nav a` termasuk `.nav-logout`.
  - `login`, `galeri`, `tutor` = 6 item tanpa `.nav-logout`; `index` = 0 item.
- Tutor panel assertions: 8 halaman + `profil` punya `.tutor .composer`, `.tutor #chat-log`, 4 `.quickbtn`, `aria-live="polite"`, dan `.tutor__meta strong` sesuai kontrak materi aktif di atas. `pustaka-kosong` empty state tanpa composer/toggle. `tutor.html` memakai `.chat-room #chat-log` dan `#pesan-tutor` + tombol "Kirim".
- Beranda: 4 `.book-card` dengan `.book-card__cover` dan `.book-card__foot`; grid wide tetap `.grid--4` dengan 4 kolom.
- Progres: `[role="progressbar"][aria-valuenow="38"]` dan 4 `.topic-card`.
- Unggah: `#file-materi`, label "Pilih file" terlihat, tombol "Unggah materi", dan `.upload-file` muncul setelah `set_input_files`.
- Profil: `#pesan-profil`, `#pesan-sandi`, tombol "Simpan perubahan", dan `[data-logout]`.
- Login flow: submit Masuk → `beranda.html`; klik `.nav-logout` → `index.html`.
- `verify.py` ditambah pengecekan anchor lokal `href="#id"`.

## Diserahkan ke builder

- Nama kelas akhir, breakpoint, dan penempatan pasti mengikuti konvensi `app.css` yang ada.
- Detail markup sprite dan urutan item nav mengikuti pola 11 halaman app yang sudah ada.
- Teks contoh di landing/profil boleh disempurnakan asal tidak menambah klaim, metrik, atau testimoni rekaan.
- Penyesuaian test mengikuti kontrak selector di atas; jangan mengganti id/label yang sudah disebut.
- Perintah verifikasi final: `python verify.py`, `python layout_audit.py`, `python visual_check.py`, dan
  `node 'C:\Users\Legion\.config\opencode\skills\hallmark\scripts\sloplint.mjs' . --genre playful --scope app --json`.

## Verification checklist

- `python verify.py` → 14 file HTML, semua tautan, anchor, dan target interaksi ada.
- `python layout_audit.py` → clean pada 1280 px dan 390 px untuk 14 halaman.
- `python visual_check.py` → 42 screenshot (14 × 1280/1920/390) + wide pass; pass tambahan 1280×640 untuk rail; alur login → beranda → logout → landing lolos; book card, progress ring, dropzone, profil, dan chat terverifikasi.
- sloplint → 0 FAIL, 0 REFLEX, 0 WARN, 1 DISMISSED (F3).
- `.hallmark/log.json` valid dan memiliki 5 entri dengan entri terbaru di awal array.
- Preview `http://127.0.0.1:3000/index.html` menampilkan landing.
