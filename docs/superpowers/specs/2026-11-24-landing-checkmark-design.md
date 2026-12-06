# Desain: perbaiki centang literal di landing page

## Intent

Badge di hero landing menampilkan teks literal `\u2713 Jawabanmu tepat`, bukan karakter
centang. Partner meminta bagian itu diganti. Setelah diselidiki, `index.html:285` memang
berisi backslash + `u2713`, sehingga browser merender kode escape sebagai teks.

## Goals

- Badge hero menampilkan `✓ Jawabanmu tepat`.
- Tidak ada perubahan visual lain di landing atau layar lain.
- Harus jelas di verifikasi bahwa penyimpangan dari file sumber ini disengaja dan hanya satu.

## Non-goal / anti-goal

- Tidak mengubah `c:\Users\Legion\Downloads\TanyaMateri_UI.html`.
- Tidak menyentuh toggle tutor seluler, sloplint, atau elemen lain yang sudah diputuskan.
- Tidak menambah ikon SVG atau markup baru.

## Constraints dan keputusan

- `index.html` tidak lagi byte-identik dengan source. Kontrak baru: **sama persis dengan
  source kecuali satu patch yang disetujui**:
  `\u2713 Jawabanmu tepat` → `✓ Jawabanmu tepat`.
- File disimpan UTF-8; karakter `✓` ditulis sebagai karakter nyata (U+2713), bukan escape.
- `verify.py` diperbarui untuk membandingkan `index.html` terhadap hasil patch dari source,
  bukan terhadap source mentah. Jika ada perubahan lain, tetap gagal.
- `visual_check.py` menambah asersi bahwa teks badge landing adalah `✓ Jawabanmu tepat`
  dan tidak mengandung `\u2713`.
- Threshold lama tidak dipakai. Sloplint tetap informational.

## Approaches

- **A (dipilih):** ganti escape literal dengan karakter `✓` asli. Satu baris, paling dekat
  dengan maksud awal, tanpa markup tambahan.
- **B:** ganti dengan ikon SVG centang inline. Lebih konsisten dengan ikon lain, tetapi
  menambah elemen dan bukan perubahan minimal yang diminta.

## Yang tersisa untuk builder

Terapkan patch satu baris, perbarui kontrak `verify.py` dan asersi `visual_check.py`, jalankan
ketiga harness, lalu tambahkan catatan di `.hallmark/log.json` dan ledger.
