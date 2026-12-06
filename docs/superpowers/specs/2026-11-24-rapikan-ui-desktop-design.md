# Rapikan UI TanyaMateri — desain

Tanggal: 2026-11-24 · Status: menunggu persetujuan

## Intent dan why

Prototipe 12 layar sudah memakai arah visual UI Lembut, tetapi results desktop masih terasa kecil: `.shell` dikunci pada `max-width:1320px` dan tinggi `min(900px, …)`, sehingga menyisakan margin ~300 px di layar 1920×1080 dan kartu materi hanya memakai area ~1240 px. Mobile sudah baik, namun tipografi dan komponen belum seragam. Beberapa menu dan interaksi juga belum konsisten antarhalaman. Partner memilih pendekatan **workspace penuh**: desktop memakai hampir seluruh jendela, mobile hanya dirapikan, dan menu/fitur diseragamkan sekalian.

## Goals

- Desktop: lepas batas 1320/900 px; konten, kartu, dan teks membesar mengikuti jendela tanpa kehilangan hierarki.
- Mobile: pertahankan tata letak yang sudah baik; rapikan font, bobot teks, chip/tab, dan kartu agar konsisten.
- Menu: navigasi utama punya jalan kembali ke beranda; `aria-current` tepat di setiap halaman; panel tutor dan quick action identik di semua layar.
- Fitur simulasi: kuis dan flashcard benar-benar bergerak antarcontoh; opsi kuis menampilkan keadaan terpilih; jawaban tutor bisa dikirim dari panel mana pun.
- Semua 12 layar, tautan, dan target interaksi tetap lolos verifikasi yang sudah ada.

## Non-goals

- Tidak mengintegrasikan Next.js, Supabase, Gemini, Grok, login asli, unggah asli, atau penulisan data.
- Tidak menambah halaman baru atau mengubah jumlah file HTML.
- Tidak mengganti palet, font Quicksand, atau identitas UI Lembut.
- Tidak mengubah status "prototipe tampilan, data contoh".

## Anti-goals

- Mobile menjadi sesak karena penambahan item navigasi.
- Kartu menjadi terlalu lebar sehingga teks sulit dibaca.
- Simulasi yang terlihat seperti data benar-benar tersimpan.
- Memakai `text-wrap: balance` pada judul display (dilarang `gates.md §5`, sudah dismissed F3).

## Constraints

- 12 file HTML statis + `app.css`, `tokens.css`, `base.css`, `app.js`; tanpa build step.
- Bahasa Indonesia, nama produk TanyaMateri, data contoh.
- Skrip verifikasi existing: `verify.py`, `layout_audit.py`, `visual_check.py`, sloplint Hallmark.
- Sloplint: 0 FAIL, 0 REFLEX, 0 WARN; F3 tetap dismissed.

## Approaches

1. **Workspace penuh (dipilih partner)** — shell mengisi hampir seluruh viewport; grid memakai `auto-fit` agar kartu membesar tanpa slot kosong; skala teks desktop naik; menu dan fitur diseragamkan. Trade-off: perubahan menyentuh hampir semua file, tapi hasilnya sesuai keluhan "banyak ruang kosong".
2. **Kartu besar terkurung** — batas dinaikkan ke ~1600×1040 px. Trade-off: lebih aman, tapi margin masih ada di monitor lebar dan keluhan utama tidak selesai.
3. **Dashboard desktop baru** — beranda disusun ulang sebagai dashboard penuh. Trade-off: paling jauh dari desain referensi dan paling berisiko merusak alur yang sudah lolos verifikasi.

## Keputusan yang sudah ditetapkan

- Medium: HTML/CSS/JS statis yang sama seperti sekarang; tidak ada framework baru.
- Shell desktop: `width: calc(100% - 48px)`, `max-width: 1920px`, `height: calc(100dvh - 48px)`, `min-height: 640px`; mobile tetap `100dvh` tanpa radius.
- Rail kiri `--rail-w: 104px`, panel tutor `--chat-w: 380px` pada desktop; tutor tetap drawer di ≤1100 px dan bottom nav di ≤760 px.
- Grid materi/progres: `repeat(auto-fit, minmax(260px, 1fr))` pada desktop (tidak ada kolom kosong), satu kolom di mobile.
- Skala teks desktop sedikit naik lewat override `@media (min-width: 761px)`; bobot tubuh 600 untuk teks utama, 500 untuk meta.
- Navigasi: tambah item **Beranda** (ikon rumah) sebagai entri pertama rail; brand tetap ke `index.html` (galeri prototipe); `aria-current` diperbaiki per halaman: beranda→Beranda, pustaka/pustaka-kosong/ringkasan→Materi, flashcard→Flashcard, kuis/kuis-penjelasan→Latihan, progres→Progres, tutor→tidak ada di rail (mode belajar menandai Tutor).
- Panel tutor: sembilan halaman yang sudah punya panel memakai struktur identik (judul, materi aktif, log dengan `id="chat-log"`, empat quick action, composer `data-chat`). `tutor.html` tetap menjadi satu layar percakapan penuh (`shell--solo`) tanpa panel kedua. `index.html` dan `login.html` tidak mendapat panel; tombol tutor mengambang dihapus dari keduanya karena tidak ada yang dibuka. `pustaka-kosong.html` memakai panel keadaan kosong tanpa composer dan tanpa tombol tutor mengambang. Semua ini keputusan desainer, bukan pilihan partner.
- Identitas panel: struktur, empat quick action, dan komponen identik; teks "materi aktif" serta isi bubble boleh mengikuti contoh tiap halaman, asal tidak berlawanan dengan keadaan halaman (pustaka kosong memakai keadaan kosong).
- Quick action: empat tautan identik di semua panel, deskripsi tersembunyi konsisten. "Ringkas bab ini" menjadi tautan ke `ringkasan.html` di semua panel, bukan tombol `data-show`.
- Mobile ≤760 px: keenam item rail tetap tampil (Beranda, Materi, Flashcard, Latihan, Progres, Unggah) sebagai bottom nav merata; pada ≤360 px ikon 40 px dan label 11 px supaya tidak sesak. Ini keputusan desainer.
- Kuis: opsi diberi `aria-pressed` awal; pilihan lain dalam grup dikosongkan; tombol "Soal berikutnya" mengganti ke soal contoh kedua dan memperbarui progres.
- Flashcard: "Kartu berikutnya" mengganti ke kartu contoh berikutnya dan memperbarui progres; "Balik kartu" tetap memakai `data-swap`.
- Inline style berulang dipindah ke kelas bersama (`.mode-nav`, `.inline-note`, `.stack`, dll.) tanpa mengubah tampilan mobile.

## Diserahkan ke builder

- Breakpoint pasti dan nama kelas akhir mengikuti konvensi `app.css` yang ada.
- Jumlah kartu contoh tambahan untuk kuis/flashcard: cukup dua sampai tiga kartu per simulasi.
- Detail implementasi JavaScript untuk pergantian soal/kartu selama tetap simulasi dan tidak menyimpan data.
- Perintah verifikasi final mengikuti skrip yang sudah ada di folder proyek.
