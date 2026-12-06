# Desain: ikon logo TanyaMateri (C1)

## Intent

Partner menyetujui opsi **C1** untuk mengganti ikon `spark` di `index.html`. Ikon baru harus langsung diterapkan ke source HTML yang sudah final. Perubahan FigCraft ditunda sampai diminta terpisah.

## Keputusan

- **C1 — Garis ringkas** dipilih dari mockup `.superpowers/brainstorm/1826-1795560117/content/logo-c-refined.html`.
- C2 (sudut lipat) ditolak karena detailnya lebih padat.
- Teks `MATERI` di dalam mark **dihapus**. Identitas hanya berupa dua sampul bertumpuk dan tiga garis putih.

## Spesifikasi visual

- Mark berdiri sendiri, tanpa tile coral dan tanpa shadow kotak.
- Sampul belakang: persegi panjang ungu `#7966B3`, radius 8, diputar `7deg`.
- Bayangan sampul depan: `#A8362F`, offset ke bawah sekitar 4 unit.
- Sampul depan: persegi panjang coral `#D94B42`, radius 8.
- Tiga garis putih di sampul depan, tinggi 3, radius 1.5, lebar berurutan 90% / 70% / 45% dari area dalam, opacity `.95` / `.8` / `.6`.
- Tidak ada teks apa pun di dalam SVG.
- Header tetap menampilkan wordmark `TanyaMateri` di sebelah kanan mark.
- Form `login` dan `register` memakai mark yang sama, lebih besar, tanpa tile.

## Constraints

- Satu-satunya file yang diubah: `C:\Users\Legion\tanyamateri-prototype\index.html`.
- Jangan menyentuh `C:\Users\Legion\Downloads\TanyaMateri_UI.html`.
- Jangan mengubah copy, warna token, layout layar lain, atau interaksi JavaScript.
- Jangan commit/push/PR.
- FigCraft (`figcraft/TanyaMateri.figcraft`) belum disinkronkan dalam tugas ini.

## Acceptance criteria

- Tidak ada `#spark` atau `<use href="#spark">` tersisa.
- Ketiga lokasi logo memakai symbol baru yang sama.
- Mark terbaca jelas pada ukuran header ~40 px dan auth ~48–56 px.
- Teks `MATERI` tidak muncul di dalam mark.
- Wordmark `TanyaMateri` masih ada di header.
