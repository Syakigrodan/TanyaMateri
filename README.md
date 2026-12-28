# TanyaMateri

**Dari tumpukan file kuliah menjadi satu meja belajar yang siap dipakai.**

Unggah PDF, slide, DOCX, atau foto catatan — TanyaMateri menyiapkan ringkasan,
kuis, flashcard, dan sesi tanya jawab yang tetap berpijak pada isi materi itu.
Cocok untuk mahasiswa yang ingin belajar ulang tanpa membuka ulang seluruh modul
dari halaman pertama.

Tampilannya mengusung konsep **Editorial Study Desk**: permukaan hangat, tipografi
`Source Serif 4` untuk judul dan `DM Sans` untuk antarmuka, serta mode terang/gelap
yang bisa diganti kapan saja.

## Cerita singkatnya

Biasanya materi kuliah tersebar di beberapa tempat: PDF dari dosen, slide dari
kelas, foto catatan tangan, dan dokumen tambahan. Saat menjelang ujian, waktu
habis untuk membaca ulang dan menyusun pertanyaan sendiri. Asisten umum juga
 belum tentu menjawab sesuai konteks mata kuliah yang sedang kamu pelajari.

TanyaMateri menyatukan semuanya per materi: satu berkas atau satu paket beberapa
berkas diproses menjadi alat belajar yang saling terhubung, lengkap dengan
penyimpanan skor dan catatan progres antar sesi.

## Alur di balik layar

```mermaid
flowchart TD
  A[Berkas / teks / foto] --> B[Ekstraksi teks, OCR & gambar materi]
  B --> C[Supabase Storage + Postgres]
  C --> D[Gemini → Groq fallback, hanya di server]
  D --> E[Ringkasan · Kuis · Flashcard]
  C --> F[Tanya Tutor: konteks dari materi]
  E --> G[Latihan & skor → Progres]
  C --> H[Asisten aplikasi: panduan & batasan]
```

Kunci AI tidak pernah dikirim ke browser; seluruh pemanggilan model berada di
route handler Next.js.

## Yang bisa kamu lakukan

**Menyiapkan materi**
- Unggah PDF, PPT/PPTX, DOCX, TXT/MD/CSV, atau foto catatan (PNG/JPG/WEBP) lewat
  drag-and-drop, atau tempel teks langsung.
- Teks diekstrak otomatis saat unggah; foto dibaca dengan OCR (Tesseract.js).
  Gambar pada PPTX/DOCX serta gambar materi lain ikut disimpan best-effort untuk
  kebutuhan soal bergambar.
- Beberapa file/catatan juga bisa disatukan menjadi satu paket materi.

**Berlatih**
- **Ringkasan:** poin penting dengan pengaturan detail & format di dialog
  *Pengaturan*, salin ke clipboard, dan visual SVG bila diminta.
- **Kuis:** pilih tipe soal lewat checklist (`pilihan ganda`, `benar/salah`,
  `jawaban singkat`, `esai`) atau campuran. Kerjakan per nomor soal dengan
  tombol lompat, acak/urutan awal, reset jawaban, tandai ragu, mode langsung atau
  kumpulkan di akhir, lengkap dengan pembahasan.
- **Tanpa angka maksimal di layar:** jumlah soal/kartu bebas diatur. Permintaan
  besar diproses bertahap dengan progres dan tombol **Tambah soal / Tambah kartu**,
  disertai peringatan jujur kalau materi terlalu sedikit.
- **Flashcard:** kartu bolak-balik 3D dengan checklist gaya (istilah–definisi,
  tanya–jawab, dan lainnya), navigasi kartu, dan visual SVG best-effort.
- **Tanya Tutor:** tanya jawab yang dijawab dari isi materi yang dibuka, dan
  memberi tahu bila pertanyaan keluar dari konteks materi.

**Menjaga progres & akun**
- **Pustaka:** cari, filter berdasarkan jenis file, urutkan, dan lanjutkan dari
  kartu materi terbaru.
- **Progres:** rata-rata skor, streak harian (zona WIB), riwayat percobaan kuis,
  dan rekomendasi materi yang perlu diulang.
- **Dua asisten yang berbeda:** *Tanya Tutor* di halaman materi menjawab dari
  materi, sedangkan *Asisten TanyaMateri* (gelembung kanan-bawah) membantu
  penggunaan aplikasi dan memberi batasan untuk topik di luar aplikasi/materi.
- **Profil:** ganti nama tampilan, lihat email & metode masuk, ganti kata sandi
  (akun email), ubah tema, hapus semua data belajar, atau hapus akun permanen
  dengan konfirmasi ketik. Reset draf juga tersedia per fitur maupun sekaligus
  lewat *Reset set belajar*.
- **Kemudahan lain:** Command Palette (`Ctrl+K` / `Cmd+K`), onboarding checklist,
  toast, shortcut keyboard, transisi splash singkat saat masuk/keluar, dan
  dukungan `prefers-reduced-motion`.

## Cuplikan antarmuka

Beranda — ringkasan progres, mulai cepat, dan tombol lanjutkan belajar:

![Beranda TanyaMateri](docs/screenshots/dashboard-desktop.png)

Ruang belajar satu materi, dari ringkasan sampai latihan:

![Ringkasan materi](docs/screenshots/workspace-ringkasan.png)

![Latihan kuis per nomor soal](docs/screenshots/workspace-kuis.png)

![Kartu flashcard](docs/screenshots/workspace-flashcard.png)

![Sesi Tanya Tutor](docs/screenshots/workspace-tutor.png)

Halaman awal dengan ilustrasi tiga buku mengambang:

![Halaman awal](docs/screenshots/landing-desktop.png)

Pengaturan akun dan data di halaman Profil:

![Halaman Profil](docs/screenshots/profile-desktop.png)

## Tumpukan teknologi

| Bagian | Dipakai |
| --- | --- |
| Aplikasi | Next.js 14 (App Router), React 18, TypeScript |
| Tampilan | Tailwind CSS, CSS Variables (token terang/gelap), `lucide-react` |
| Data & login | Supabase (Auth, Postgres, Storage bucket `materials`) |
| Kecerdasan buatan | Gemini (utama) + Groq (fallback), server-side |
| Pemrosesan berkas | `pdf-parse`, `mammoth`, `jszip`, Tesseract.js |

## Menyiapkan proyek

### Kebutuhan minimal
- Node.js 18+ (disarankan 20+) dan npm
- Proyek Supabase
- Minimal satu kunci API AI (Gemini atau Groq)

### Variabel lingkungan

Salin `.env.example` ke `.env.local`, lalu isi nilainya:

```bash
copy .env.example .env.local   # Windows
# cp .env.example .env.local   # macOS/Linux
```

| Nama | Perlu? | Kegunaan |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | wajib | Alamat proyek Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | wajib | Kunci anon Supabase |
| `GEMINI_API_KEY` | salah satu AI | Generasi konten lewat Gemini |
| `GROQ_API_KEY` | salah satu AI | Fallback/alternatif Gemini |
| `GEMINI_MODEL`, `GROQ_MODEL` | opsional | Ganti model bawaan |
| `SUPABASE_SERVICE_ROLE_KEY` | untuk hapus akun | Khusus server, dipakai `/api/account` DELETE |

> Jangan pernah menaruh `.env.local` atau `SUPABASE_SERVICE_ROLE_KEY` di repositori.

### Supabase
1. Jalankan isi [`supabase/schema.sql`](./supabase/schema.sql) melalui SQL Editor.
2. Buat bucket Storage bernama `materials` (private) dengan kebijakan RLS yang sesuai.
3. Isi variabel Supabase di `.env.local`. Tanpa `SUPABASE_SERVICE_ROLE_KEY`,
   seluruh fitur tetap jadi kecuali **Hapus akun permanen** (akan menampilkan
   pesan kesalahan yang jelas).

### Menjalankan & memeriksa

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`. Pemeriksaan tambahan:

```bash
node --experimental-strip-types --test src/lib/assistant.test.ts src/lib/quiz.test.ts
npx tsc --noEmit
npm run build
```

Untuk deploy ke Vercel, set variabel lingkungan yang sama di pengaturan proyek
Vercel dan pastikan URL redirect Auth Supabase mengarah ke domain hasil deploy
(`/auth/callback`).

## Mulai belajar dalam beberapa langkah

1. Daftar atau masuk, buka **Unggah materi**, lalu masukkan berkas atau teks kuliah.
2. Buka materi tersebut, atur detail ringkasan lewat **Pengaturan**, lalu buat ringkasan.
3. Di tab **Kuis**, centang tipe soal yang diinginkan, buat kuis, lalu kerjakan
   per nomor soal sampai selesai untuk menyimpan skor.
4. Balik kartu di tab **Flashcard**, atau tanyakan bagian yang belum paham di
   **Tanya Tutor**.
5. Pantau skor, streak, dan topik yang perlu diulang di **Progres**; kelola nama,
   kata sandi, tema, dan data di **Profil**.

## Hal yang perlu diketahui

- Fitur AI memerlukan minimal satu kunci API (Gemini/Groq) dan teks materi yang
  cukup (≥ 30 karakter). Hasil OCR sangat bergantung pada kejelasan foto.
- Batas aman per permintaan AI adalah 200 item; untuk jumlah lebih besar, gunakan
  tombol **Tambah soal / Tambah kartu** sampai tercapai. Materi yang sangat pendek
  bisa menghasilkan pertanyaan yang berulang.
- Gambar yang tertanam di PDF belum diekstrak otomatis; untuk soal bergambar dari
  PDF, unggah juga tangkapan halaman terkait (PNG/JPG/WebP). Jika tidak ada gambar
  materi, AI dapat membuat diagram SVG sederhana secara best-effort.
- *Tanya Tutor* hanya menjawab berdasarkan konteks materi, sementara *Asisten
  TanyaMateri* berupa FAQ rule-based untuk penggunaan aplikasi — keduanya bukan
  asisten percakapan umum.
- **Hapus akun permanen** akan membersihkan akun beserta seluruh data dan berkas
  storage, tetapi memerlukan `SUPABASE_SERVICE_ROLE_KEY` di sisi server.

## Peta direktori

```text
src/
  app/            halaman (landing, auth, /app/*) & route handler API
  components/     AppShell, MaterialWorkspace, ProfileSettings, SplashOverlay, ui/
  lib/            logika kuis, asisten, material/gambar, klien Supabase & tes
supabase/         schema.sql
docs/screenshots/ cuplikan antarmuka yang dipakai di README ini
```

## Lisensi

Kode, aturan, dan desain dibuat untuk TanyaMateri. Dependensi pihak ketiga
memakai lisensi masing-masing.
