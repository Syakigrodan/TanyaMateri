# FigCraft icon + collision cleanup design

## Status

Menunggu persetujuan partner.

## Source of truth

- `index.html` satu-satunya acuan visual, teks, warna, dan ikon.
- Target: `figcraft/TanyaMateri.figcraft`.
- Dilarang mengubah `C:\Users\Legion\Downloads\TanyaMateri_UI.html`.
- Tidak ada commit/push/PR.

## Pendekatan yang dipilih

Partner memilih: **Komponen ikon + cleanup state**.

Kita tetap memakai 35 frame yang ada, tidak membangun ulang seluruh file dari nol. Yang diubah:

1. library ikon native di `Component Strip`;
2. semua slot ikon yang berupa ellipse kosong / glyph teks / warna salah;
3. geometri teks yang tabrakan;
4. layer state lama yang ikut terlihat pada frame state.

`images: 0` harus tetap. Semua ikon berupa `VECTOR` atau `INSTANCE` dari komponen vektor.

## Akar masalah

1. **Ikon hilang bentuk**
   - HTML memakai `<symbol>` + `<use href="#...">`.
   - Generator lama mengubah sebagian besar ikon menjadi `ELLIPSE` bernama `IconDot` (197 instance) tanpa anak vektor.
   - Ikon lain menjadi teks placeholder: `↑`, `➤`, `💬`, `♪`.
   - Latar ikon feature card juga salah: `#F2E8DE`, bukan warna inline HTML (`#7966B3`, `#D94B42`, `#2F9C8E`, `#F2A540`, `#52708F`, `#8A6D5E`).

2. **Teks buku tabrakan**
   - Komponen `BookCover` dan 21 instance menaruh label format di bawah judul.
   - HTML `.bk` memakai flex column `space-between`: format di atas, judul di bawah.
   - `lineHeight` judul 150% membuat 3 baris judul tingginya 72px, menimpa label format.

3. **Frame state menumpuk layer**
   - `quiz-explain-*` dan `quiz-result-*` masih menyimpan elemen kuis awal di bawah kartu hasil/penjelasan.
   - `upload-loading-*` masih menyimpan form upload di bawah overlay loading.
   - `chat-*-desktop` punya `chat overlay focus` buatan yang tidak ada di HTML 1280px.
   - `chat-*-mobile` masih menampilkan fab/bottom nav yang tertutup panel chat.

4. **Heading/sub mobile tabrakan**
   - `landing-mobile`: `features h2` tinggi 58px berakhir di y=802, `features sub` mulai y=792.
   - `landing-mobile`: `band title` berakhir di y=2548, `band sub` mulai y=2540.

## Implementasi

### 1. Library ikon native

Tambahkan komponen di `Component Strip` untuk simbol HTML:

`book`, `fl`, `quiz`, `chart`, `up`, `back`, `nx`, `bulb`, `send`, `clip`, `se`, `bell`, `chat`, `user`, `out`.

Setiap komponen berisi satu `VECTOR` dengan `path` persis dari `<symbol>` HTML, `stroke` sesuai konteks, `strokeWeight: 2.2`, `strokeAlign: center`, `strokeCap/join: round`, tanpa fill. Nama komponen memakai prefiks `Icon/` agar mudah diaudit.

Logo C1 dan Google G yang sudah benar tidak diubah.

### 2. Pasang ikon ke slot

- Feature card: ganti `IconDot` tetap sebagai latar, warna sesuai HTML, tambahkan instance ikon putih di tengah (`up`, `book`, `fl`, `quiz`, `chat`, `chart`).
- Rail desktop & nav mobile: tambahkan ikon `book`, `fl`, `quiz`, `chart`, `user`, `out` di dalam circle; warna mengikuti state (putih / ungu / coral).
- Tombol aksi: pasang `back` pada tombol kembali, `up` pada shelf upload / unggah materi / dropzone, `se` pada search, `bell` pada notifikasi, `clip` pada lampiran, `send` pada tombol kirim, `chat` pada fab, `nx` pada chat context.
- Hapus atau sembunyikan glyph teks placeholder yang digantikan.

### 3. Perbaiki buku

Pada `BookCover` dan semua instance `book card *`:

- pindahkan `Body` (format: PDF/PPT/Foto/DOCX) ke bagian atas cover;
- judul tetap di bawah;
- `lineHeight` judul diubah ke `125%` sesuai `.bk b { line-height: 1.25 }`;
- pastikan bounding box judul dan format tidak beririsan.

### 4. Cleanup state

Frame state diperlakukan sebagai tampilan setelah perubahan state HTML：

- `quiz-explain-*`: sembunyikan elemen kuis dasar yang tertutup; kartu penjelasan ditempatkan rapi di area konten.
- `quiz-result-*`: sembunyikan `qbody`; tampilkan kartu hasil saja.
- `upload-loading-*`: sembunyikan grup `#upF` (dropzone, chip, textarea, nama, error, tombol proses); tampilkan panel loading saja.
- `chat-*-desktop`: sembunyikan `chat overlay focus` dan tiga teksnya; panel chat tetap di kolom kanan seperti HTML 1280px.
- `chat-*-mobile`: sembunyikan fab dan bottom nav saat panel chat terbuka.

Semua perubahan `visible` hanya pada frame state; komponen sumber tidak dirusak.

### 5. Perbaiki heading/sub mobile

- `features sub` diturunkan sampai tidak menimpa `features h2`.
- `band sub` diturunkan sampai tidak menimpa `band title`.
- Periksa kembali seluruh pasangan teks dengan overlap ratio > 5%; sisakan hanya tumpang tindih yang memang ada di HTML (contoh: teks di dalam tombol/latar).

## TDD dan verifikasi

Sebelum implementasi, tambahkan/update test untuk:

- tidak ada `IconDot` tanpa anak vektor;
- tidak ada glyph teks `↑`, `➤`, `💬`, `♪`;
- setiap ikon HTML yang dipakai punya komponen `Icon/*`;
- title/body pada `BookCover` tidak overlap;
- tidak ada overlap text-text > 5% di dalam frame yang sama kecuali whitelist eksplisit;
- `images === 0`;
- 13 label `Tulis pertanyaanmu` tetap terhubung ke frame typed yang benar;
- semua interaksi masih punya destination valid.

Verifikasi akhir:

1. `python -m unittest discover -s tests -v`.
2. Structural gate FigCraft: frame count, images, components, variables, interactions, font report.
3. Export PNG frame yang diperbaiki dan cek manual.
4. `save_file` ke `figcraft/TanyaMateri.figcraft`, `dirty:false`, reload GUI.

## Non-goal

- Tidak mengubah `index.html`.
- Tidak menambah image raster.
- Tidak menghapus frame/interaksi yang sudah disetujui.
- Tidak commit/push/PR.
