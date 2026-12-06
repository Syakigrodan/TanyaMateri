# Desain: ganti seluruh prototipe dengan TanyaMateri_UI.html

## Intent

Partner tidak suka hasil rombakan 14 halaman dan meminta prototipe diganti seluruhnya dengan
`c:\Users\Legion\Downloads\TanyaMateri_UI.html`. File itulah source of truth baru. Tidak ada
redesain lanjutan.

## Tujuan

- Root proyek berisi **satu** file HTML yang isinya identik dengan file yang diberikan.
- Semua layar di dalam file itu (landing, login, daftar, beranda, unggah, ringkasan, flashcard,
  kuis, profil, progres, panel tutor) tetap bisa dibuka dan dipakai lewat JS bawaan file.
- Harus verifikasi ditulis ulang supaya menguji file tunggal ini, bukan 14 halaman lama.
- Tidak ada sisa tampilan dari desain lama yang dibenci partner.

## Non-goal / anti-goal

- Bukan migrasi ke 14 halaman, bukan perbaikan estetik, bukan penambahan fitur.
- Jangan "memperbagus" file sumber: tidak mengubah warna, teks, atau struktur demi lolos linter.
- Bukan port ke framework atau build step.

## Constraints dan keputusan

- File disalin **byte-for-byte** ke `index.html` supaya preview `http://127.0.0.1:3000/index.html`
  tetap works. Tidak disimpan duplikat dengan nama lain. (Keputusan saya: partner tidak menentukan
  nama file.)
- 13 HTML lain plus `app.css`, `base.css`, `tokens.css`, `app.js` dihapus. Folder `screenshots`
  diisi ulang oleh harness baru.
- `localStorage` **dipertahankan** karena ada di file sumber. Aturan lama "tanpa penyimpanan nyata"
  secara eksplisit diganti oleh pilihan A. Semua aksi lain tetap simulasi tanpa server/AI nyata.
- `sloplint` diturunkan dari gate jadi laporan informasi saja: file sumber memiliki SVG tanpa
  `aria-hidden`, em dash, dan meta string yang akan melanggar aturan lama. Memaksanya lulus berarti
  mengubah file yang diminta partner. Temuan tetap dilaporkan, tidak diperbaiki.
- `verify.py`, `visual_check.py`, `layout_audit.py` ditulis ulang dengan kontrak baru: tautan dan
  `data-go` menuju layer yang ada, tidak ada error konsol, tidak ada overflow horizontal pada
  1280×800 dan 390×844, dan alur utama (login → beranda, pilih file → nama muncul, jawab kuis,
  kirim pesan tutor) bekerja. Threshold lama (body 16 px, tap 44 px) tidak dipakai sebagai gate.
- `.hallmark/log.json` dipertahankan sebagai arsip dan diberi entri baru untuk swap ini.

## Pendekatan yang dipertimbangkan

- **A (dipilih partner):** swap penuh ke file tunggal. Paling singkat dan hasilnya persis file
  punyamu; biaya: asersi lama dan constraint lama dibuang.
- B: swap penuh + hapus `localStorage` + paksa sloplint. Ditolak karena mengubah file sumber.
- C: pakai file hanya sebagai referensi visual untuk 14 halaman. Ditolak karena bukan "ganti semua".

## Yang tersisa untuk builder

Buat rencana implementasi: salin file, hapus file lama, tulis ulang tiga skrip verifikasi,
jalankan suite, laporkan temuan sloplint sebagai informasi, dan tutup ledger.
