# TanyaMateri — meja belajar dari materimu sendiri

Materi kuliah sering berhenti di folder unduhan: PDF, slide, dan foto catatan menumpuk,
lalu saat ujian datang kita mulai dari halaman pertama lagi. TanyaMateri mengubah
materi yang kamu unggah menjadi **ringkasan, kuis, flashcard, dan sesi tanya jawab**
yang jawabannya hanya bersumber dari materi itu sendiri.

Dibuat untuk mahasiswa Indonesia, dengan identitas visual **Editorial Study Desk**:
tenang, mudah dibaca, dan fokus pada belajar.

## Masalah

Belajar dari banyak file PDF/PPT/DOCX dan foto catatan itu melelahkan: mencari poin
penting harus membaca ulang, menyusun soal latihan sendiri butuh waktu, dan bertanya
ke asisten umum sering menjawab di luar konteks kuliah yang sedang dipelajari.
TanyaMateri merapikan seluruh alur itu dalam satu meja belajar per materi.

## Fitur utama

- **Unggah apa saja.** PDF, PPT/PPTX, DOCX, TXT/MD/CSV, atau foto catatan
  (PNG/JPG/WEBP), lewat drag-and-drop atau tempel teks langsung. Teks diekstrak
  otomatis; foto dibaca dengan OCR (Tesseract.js); gambar pada PPTX/DOCX dan
  gambar materi ikut dimanifestasikan best-effort.
- **Ringkasan terstruktur.** Poin-poin penting dengan pengaturan tingkat detail &
  format di dialog **Pengaturan**, dukungan visual SVG bila diminta, dan tombol salin.
- **Kuis yang benar-benar bisa dipakai latihan.** Checklist tipe soal
  (`pilihan ganda`, `benar/salah`, `jawaban singkat`, `esai`) dan campuran;
  navigasi per nomor soal (sebelumnya/berikutnya/lompat), acak urutan, urutan awal,
  reset jawaban, tandai ragu, mode *langsung per soal* atau *kumpulkan di akhir*,
  pembahasan, serta skor yang tersimpan ke halaman Progres.
- **Tanpa batas keras di UI.** Jumlah soal/kartu bebas diatur; karena batas aman
  per permintaan AI, generator berjalan bertahap (*batching*) dengan progres dan
  tombol **Tambah soal / Tambah kartu**, plus peringatan jujur bila materi terlalu
  sedikit untuk jumlah yang diminta.
- **Flashcard bolak-balik 3D.** Checklist gaya kartu (istilah–definisi, tanya–jawab,
  dan jenis lainnya), dukungan visual SVG best-effort, serta navigasi kartu.
- **Dua asisten yang berbeda peran:**
  - **Tanya Tutor** (halaman materi): tanya jawab yang dijawab dari isi materi yang
    terhubung, dan memberi tahu bila pertanyaan di luar materi.
  - **Asisten TanyaMateri** (gelembung mengambang): panduan penggunaan aplikasi
    (unggah, kuis, flashcard, reset, akun, tema), dengan batasan jelas untuk
    pertanyaan di luar aplikasi/materi.
- **Pustaka & Progres.** Cari, filter tipe file, urutkan, kartu *Lanjutkan belajar*,
  rekomendasi materi yang perlu diulang, rata-rata skor, streak harian (WIB), dan
  riwayat percobaan kuis.
- **Kelola hasil & akun.** Reset per fitur atau **Reset set belajar** (checklist),
  hapus semua data belajar, ganti nama tampilan, ganti kata sandi (akun email),
  hapus akun permanen dengan konfirmasi ketik, dan tema terang/gelap di Profil.
- **Detail produk.** Command Palette (`Ctrl+K` / `Cmd+K`), onboarding checklist,
  toast konsisten, shortcut keyboard, transisi splash singkat saat masuk/keluar,
  serta dukungan `prefers-reduced-motion`.

## Arsitektur

```mermaid
flowchart LR
  U[Unggah: PDF/PPT/DOCX/Teks/Foto] --> E[Ekstraksi teks + OCR + manifest gambar]
  E --> S[Supabase Storage + Postgres]
  S --> AI[Gemini primer -> Groq fallback]
  AI --> R[Ringkasan]
  AI --> Q[Kuis + pembahasan]
  AI --> F[Flashcard]
  S --> T[Tanya Tutor: jawaban dari konteks materi]
  Q --> P[Progres: skor, streak, topik lemah]
  S --> A[Asisten aplikasi: panduan & guardrail]
```

Seluruh panggilan model AI dan kredensialnya hanya berjalan di server-side
(route handlers Next.js), tidak pernah diekspos ke browser.

### Tampilan

**Landing page** — tiga buku mengambang, identitas *Editorial Study Desk*:

![Landing page](docs/screenshots/landing-desktop.png)

**Beranda / Dashboard** — mulai cepat, lanjutkan belajar, dan ringkasan progres:

![Dashboard](docs/screenshots/dashboard-desktop.png)

**Ruang belajar materi** — Ringkasan, Kuis, Flashcard, dan Tanya Tutor dalam satu tempat:

![Ringkasan materi](docs/screenshots/workspace-ringkasan.png)

![Kuis per nomor soal](docs/screenshots/workspace-kuis.png)

![Flashcard bolak-balik](docs/screenshots/workspace-flashcard.png)

![Tanya Tutor berbasis materi](docs/screenshots/workspace-tutor.png)

**Profil & akun** — ganti nama, keamanan, tema, dan zona berbahaya:

![Halaman profil](docs/screenshots/profile-desktop.png)

## Tech stack

- Next.js 14 (App Router), React 18, TypeScript
- Tailwind CSS + CSS Variables (token light/dark) + `lucide-react`
- Supabase (Auth + Postgres + Storage)
- Gemini (primer) + Groq (fallback) untuk generasi AI, dipanggil server-side
- `pdf-parse`, `mammoth`, `jszip`, Tesseract.js untuk ekstraksi berkas & OCR

## Prasyarat

- Node.js 18+ (disarankan 20+)
- npm
- Proyek Supabase (Auth + Storage bucket `materials`)
- Minimal satu API key AI: `GEMINI_API_KEY` atau `GROQ_API_KEY`

## Environment variables

Lihat `.env.example`.

| Variabel | Wajib | Fungsi |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | ya | URL proyek Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ya | Kunci anon Supabase (client & server) |
| `GEMINI_API_KEY` | salah satu AI | API key Gemini untuk generasi ringkasan/kuis/flashcard/tutor |
| `GROQ_API_KEY` | salah satu AI | API key Groq sebagai fallback/alternatif |
| `GEMINI_MODEL` | tidak | Override model Gemini default |
| `GROQ_MODEL` | tidak | Override model Groq default |
| `SUPABASE_SERVICE_ROLE_KEY` | untuk hapus akun | Kunci service role (server only), dipakai `/api/account` DELETE |

> Jangan commit `.env.local` atau `SUPABASE_SERVICE_ROLE_KEY` ke repositori.

## Menjalankan

```bash
npm install
copy .env.example .env.local   # Windows
# cp .env.example .env.local   # macOS/Linux
npm run dev
```

Buka `http://localhost:3000`.

### Setup Supabase

1. Buat proyek Supabase.
2. Jalankan isi [`supabase/schema.sql`](./supabase/schema.sql) di SQL Editor.
3. Buat Storage bucket bernama `materials` (private) dengan kebijakan akses yang
   sesuai RLS; aplikasi mengunggah file materi dan aset gambar ekstraksi ke bucket ini.
4. Isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` di `.env.local`.
   Untuk mengaktifkan **Hapus akun permanen**, isi juga `SUPABASE_SERVICE_ROLE_KEY`.

Verifikasi lokal:

```bash
node --experimental-strip-types --test src/lib/assistant.test.ts src/lib/quiz.test.ts
npx tsc --noEmit
npm run build
```

## Contoh penggunaan

1. **Daftar / Masuk**, lalu unggah PDF, PPT, DOCX, atau foto catatan dari **Unggah materi**
   (bisa juga menempel teks langsung).
2. Buka materi dari **Beranda** atau **Pustaka**. Di tab **Ringkasan**, tekan
   **Pengaturan** untuk mengatur detail/format lalu **Buat ringkasan**.
3. Pindah ke tab **Kuis**, atur jumlah & checklist tipe soal lewat **Pengaturan**,
   lalu **Buat kuis baru**. Kerjakan per nomor soal, tandai yang ragu, dan lihat
   pembahasan + skor di akhir.
4. Pindah ke tab **Flashcard** untuk membalik kartu, atau **Tanya Tutor** untuk
   bertanya hanya seputar isi materi itu.
5. Cek **Progres** untuk rata-rata skor, streak, dan materi yang perlu diulang.
6. Di **Profil**, ganti nama tampilan, ganti kata sandi (akun email), ganti tema,
   hapus data belajar, atau hapus akun permanen.

## Batasan yang diakui

- Generasi AI butuh minimal salah satu API key (Gemini/Groq) dan teks materi yang
  cukup (>= 30 karakter). Kualitas OCR bergantung pada kejelasan foto/catatan.
- "Tanpa batas keras" diimplementasikan best-effort: UI bebas, satu permintaan AI
  dibatasi aman hingga 200 item, dan jumlah besar diproses bertahap lewat tombol
  **Tambah soal / Tambah kartu**. Materi yang terlalu singkat dapat menghasilkan
  soal/kartu yang berulang.
- Gambar yang tertanam di PDF belum diekstrak otomatis; untuk soal bergambar dari
  PDF, unggah juga screenshot halaman terkait (PNG/JPG/WebP). Bila gambar materi
  tidak tersedia, AI dapat membuat diagram SVG sederhana secara best-effort.
- **Tanya Tutor** dibatasi pada konteks materi, **Asisten TanyaMateri** adalah FAQ
  rule-based untuk penggunaan aplikasi (bukan model percakapan umum).
- **Hapus akun permanen** memerlukan `SUPABASE_SERVICE_ROLE_KEY` di environment server;
  tanpa kunci ini tombol akan menampilkan pesan error yang jelas.

## Lisensi & kredit

Dibuat untuk TanyaMateri. Dependensi pihak ketiga memakai lisensi masing-masing.
