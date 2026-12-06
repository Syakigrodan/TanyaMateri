# Desain: rebuild native TanyaMateri di FigCraft

## Intent

Partner ingin seluruh UI dan prototipe TanyaMateri yang sudah final di `index.html` dibuatkan **sama persis di FigCraft**, dengan layer yang tetap bisa diedit, lalu dibuka langsung di aplikasi FigCraft supaya bisa dilihat dan disentuh. Ini bukan permintaan desain ulang: HTML statis yang sudah disetujui adalah source of truth visual.

## Goals

- Seluruh 10 layar hadir sebagai frame FigCraft native yang editable.
- Versi desktop (1280×800) dan mobile (390×844) keduanya dibuat, sehingga 20 frame layar + 2 frame state tambahan = 22 frame sesuai screenshot harness yang sudah ada.
- Elemen visual dibangun dari text layer, shape, vector, gradient, dan efek FigCraft — bukan flattened screenshot.
- Prototipe FigCraft punya hot spot navigasi untuk alur publik, auth, rail/nav, kartu materi, upload, kuis, chat, dan logout.
- Hasil disimpan sebagai `.figcraft`, lalu dibuka di aplikasi FigCraft GUI yang sudah berjalan.
- Tidak mengubah `index.html`, source Downloads, harness, atau design doc sebelumnya.

## Non-goal / anti-goal

- Tidak meniru logika JavaScript (validasi form, localStorage, timer upload, jawaban kuis) secara fungsional; prototipe FigCraft hanya merepresentasikan transisi antarframe.
- Tidak mengubah warna, copy, layout, atau komponen dari HTML.
- Tidak memakai image layer untuk seluruh layar.
- Tidak commit/push/PR.

## Constraints dan keputusan

- Source of truth: `C:\Users\Legion\tanyamateri-prototype\index.html` (final, badge sudah `✓ Jawabanmu tepat`).
- Aplikasi FigCraft GUI berjalan di `C:\Program Files\ArtCraft\FigCraft\figcraft.exe`, tetapi tidak dimulai dengan `--control PORT`, sehingga tool MCP tidak bisa attach ke jendela itu. Strategi: bangun lewat MCP headless → simpan `.figcraft` → buka file itu di GUI dengan `Start-Process`. Render PNG dari headless tetap saya berikan sebagai bukti.
- Font: Quicksand 500/600/700 bila tersedia; fallback sistem mengikuti perilaku HTML. Jika font berbeda, itu dicatat sebagai keterbatasan render, bukan alasan mengganti desain.
- Token visual diambil dari CSS `index.html`: bg `#D8C6B8`, frame `#EBDFD4`, panel `#FCF7F2`, panel-2 `#F2E8DE`, teks `#43342F`, muted `#74645D`, ungu `#7966B3`, coral `#D94B42`, teal `#2F9C8E`, biru `#52708F`, kuning `#F2A540`; radius pill 99px dan kartu 16–30px; shadow lembut `0 6px 14px rgba(110,80,60,.16)`.
- Setiap teks yang terlihat harus menjadi text layer dengan `characters` sesuai copy HTML. Ikon 24px dibangun sebagai vector stroke; Google logo memakai 4 path warna; donut memakai arc/gradient; highlight buku dan dekorasi radial memakai gradient FigCraft.
- Komponen berulang (button/pill, kartu materi, feature card, rail item, bottom nav item, chat bubble, input) dibuat sebagai component agar editabel dan konsisten, lalu di-instance di frame.

## Approaches

- **A (dipilih):** rebuild native editable dengan component + instance dan prototype interaction. Sesuai permintaan partner untuk layer editable dan FigCraft yang dibuka langsung. Biaya: jumlah layer besar dan render bisa sedikit beda karena font engine.
- **B:** render HTML ke PNG lalu import sebagai image layer + hotspot. Paling mirip piksel, tetapi tidak editable per elemen. Ditolak karena partner mengoreksi bahwa maxudnya memang bisa diedit.
- **C:** hybrid native + gambar untuk dekorasi kompleks. Lebih cepat, tetapi masih menyisakan bagian yang tidak editable dan potensi inkonsistensi. Ditolak karena partner ingin semuanya di FigCraft secara editable.

## Struktur artefak

- File: `C:\Users\Legion\tanyamateri-prototype\figcraft\TanyaMateri.figcraft`.
- Page: `TanyaMateri`.
- Frame desktop: `landing`, `login`, `register`, `home`, `upload`, `summary`, `flash`, `quiz`, `profile`, `progress` dengan suffix `-desktop`.
- Frame mobile: sepuluh nama yang sama dengan suffix `-mobile`.
- Frame state: `quiz-result-desktop`, `chat-toggle-mobile`.
- Flow starting point: `landing-desktop`, bernama `TanyaMateri — alur utama`.

## Cakupan prototype

- Publik: `Masuk` → `login-*`, `Daftar gratis`/`Mulai gratis` → `register-*`, `Saya sudah punya akun` → `login-*`, brand → `landing-*`.
- Auth: submit email/Google di `login-*`/`register-*` → `home-*`; link `Daftar` → `register-*`; `Masuk` → `login-*`; `Kembali ke beranda` → `landing-*`.
- App: rail dan bottom nav → `home`, `upload`, `flash`, `quiz`, `progress`, `profile`; `Keluar` → `landing-*`.
- Home/search: kartu buku → `summary-*`; `Unggah materi` → `upload-*`; shortcut → `flash-*`, `quiz-*`, `progress-*`; `Latih sekarang` → `quiz-*`.
- Upload: `Proses materi` → `summary-*` (state loading bisa direpresentasikan dengan frame `upload-loading-*` bila mudah; kalau tidak, cukup transisi langsung).
- Summary/tabs: `Flashcard`, `Kuis`, `Progres` → frame terkait; `Mulai kuis` → `quiz-*`.
- Quiz: `Cek jawaban` menampilkan state penjelasan pada frame yang sama; `Lanjut` → soal berikutnya atau `quiz-result-desktop`; `Ulangi kuis` → `quiz-*`; `Lihat progres` → `progress-*`.
- Flash: kartu dan tombol `Belum paham`/`Sudah paham` berpindah ke kartu berikutnya pada frame yang sama atau frame flash state.
- Chat: FAB/toggle → `chat-toggle-mobile` / overlay pada frame app; suggestion dan kirim menambah bubble visual pada frame state.
- Profil: `Simpan perubahan` → state profil sama; `Keluar` → `landing-*`.

## Keputusan dari builder-check

- **Teks runtime yang authoritative:** 22 screenshot harness (dengan sesi seeded `Dewi / dewi@example.com`) dipakai untuk copy yang tampil, seperti `Selamat dinama, Dewi!`, `Soal 1 dari 5`, empat opsi kuis, bubble chat, dan hasil `1 dari 5`. `index.html` tetap authoritative untuk struktur, token, dan teks statis. Markup kosong seperti `#qn` atau `#qq` tidak boleh dibuat kosong di FigCraft.
- **Jumlah frame:** 22 frame baseline wajib ada. Frame state tambahan diperbolehkan bila alur mobile/desktop memerlukan target (misalnya penjelasan kuis, hasil kuis mobile, flash state, chat open). Jumlah akhir dilaporkan; tidak ada batas 22 keras.
- **Ukuran frame:** tepat `1280×800` dan `390×844`, mengikuti PNG. Konten di bawah area terlihat tetap dibangun sebagai layer di dalam frame dan dijangkau lewat aksi `scrollTo`, bukan artboard terpisah yang lebih tinggi.
- **Judul summary:** `summary-*` memakai `Basis Data: Normalisasi` sebagai contoh utama. Empat kartu buku tetap menuju ke summary; perubahan judul per buku direpresentasikan dengan override text component atau frame state tambahan bila perlu. Layer judulnya editable.

## Yang tersisa untuk builder

1. Buat style/variable token dan component dasar.
2. Bangun 22 frame native dengan konten dan layout sesuai HTML.
3. Pasang interaction/flow di atasnya.
4. Verifikasi dengan `inspect_document`, `get_node`, `screenshot`, dan render/export.
5. Simpan `.figcraft` dan buka di GUI FigCraft; laporkan path file serta bukti render.
