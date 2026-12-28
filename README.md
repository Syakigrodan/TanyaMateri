# TanyaMateri — Meja Belajar AI dari Materi Kuliahmu

[![Deploy](https://img.shields.io/badge/deploy-Vercel-000000?logo=vercel)](https://vercel.com)
[![Next.js](https://img.shields.io/badge/Next.js-14-000000?logo=nextdotjs)](https://nextjs.org)

**Demo:** _(Lokal / Vercel)_

## Tentang

Materi kuliah sering kali menumpuk di folder unduhan: PDF, slide presentasi, dokumen Word, dan foto catatan tangan. Saat ujian mendekat, mahasiswa harus membaca ulang semuanya dari awal. **TanyaMateri** mengubah tumpukan materi tersebut menjadi meja belajar interaktif yang berisi ringkasan terstruktur, kuis adaptif, flashcard, dan tutor AI yang jawabannya **hanya bersumber dari materi yang diunggah**.

Dibuat untuk mahasiswa Indonesia dengan identitas visual **Editorial Study Desk** — tenang, fokus, dan bebas gangguan. Tidak ada jawaban halusinasi di luar materi kuliah.

## Fitur

| Fitur | Deskripsi |
| --- | --- |
| **Unggah multi-format** | Unggah PDF, PPT/PPTX, DOCX, TXT/MD/CSV, atau foto catatan (OCR Tesseract.js). |
| **Ringkasan terstruktur** | Poin penting otomatis dengan pengaturan detail dan format via dialog Pengaturan. |
| **Kuis adaptif** | Pilih tipe soal (pilihan ganda, benar/salah, singkat, esai), kerjakan per nomor soal, tandai ragu, dan tinjau pembahasan. |
| **Tanpa batas keras** | Jumlah soal/kartu bebas; generator berjalan bertahap (*batching*) dengan progres dan tombol tambah. |
| **Flashcard 3D** | Kartu bolak-balik interaktif untuk menghafal istilah dan konsep kunci. |
| **Tanya Tutor AI** | Tanya jawab yang jawabannya bersumber langsung dari materi; memberi tahu jika pertanyaan di luar konteks. |
| **Pustaka & Progres** | Pantau rata-rata skor, streak harian (WIB), riwayat kuis, dan materi yang perlu diulang. |
| **Pengelolaan Akun & Profil** | Ganti nama, ubah sandi, tema terang/gelap, reset data belajar, dan hapus akun permanen. |

### Tampilan

**Halaman awal (Landing):**
![Landing](docs/screenshots/landing-desktop.png)

**Beranda / Dashboard:**
![Dashboard](docs/screenshots/dashboard-desktop.png)

**Ruang belajar materi (Ringkasan, Kuis, Flashcard, Tutor):**
![Ringkasan](docs/screenshots/workspace-ringkasan.png)
![Kuis](docs/screenshots/workspace-kuis.png)
![Flashcard](docs/screenshots/workspace-flashcard.png)
![Tutor](docs/screenshots/workspace-tutor.png)

**Profil & Pengaturan Akun:**
![Profil](docs/screenshots/profile-desktop.png)

## Arsitektur & cara kerja AI

```mermaid
flowchart LR
  U["Mahasiswa / Browser"] --> N["Next.js App Router"]
  N --> S["Route Handlers (Server-side)"]
  S --> DB[("Supabase Postgres + Storage")]
  S --> AI["AI Router"]
  AI --> G["Google Gemini"]
  AI --> X["Groq (Fallback)"]
  S --> O["Ekstraksi PDF / Mammoth / OCR"]
```

Seluruh panggilan model AI dan kunci API dijalankan eksklusif di server-side (Next.js Route Handlers), memastikan kredensial tidak pernah bocor ke browser. 

Router AI mencoba **Gemini -> Groq**. Jika terjadi kuota habis (429), galat server, atau timeout, sistem berpindah otomatis ke penyedia cadangan. Materi yang diunggah diekstrak teksnya, disimpan di Supabase, lalu dijadikan konteks RAG / prompt terbatas untuk ringkasan, kuis, flashcard, dan Tanya Tutor.

## Tech stack

- **Framework:** Next.js 14 App Router, React 18, TypeScript strict, Tailwind CSS.
- **Data & Auth:** Supabase (Auth, Postgres, Storage bucket `materials`), route handlers dengan server-side service role.
- **Kecerdasan Buatan:** Google Gemini (utama) + Groq (fallback), dipanggil melalui server side.
- **Pemrosesan Berkas & OCR:** `pdf-parse`, `mammoth`, `jszip`, `tesseract.js`.
- **UI & Ikon:** Tailwind CSS custom token (Editorial Study Desk, Light/Dark), `lucide-react`.

## Menjalankan lokal

Prasyarat: Node.js 18+ (disarankan 20+), npm, dan proyek Supabase.

```bash
git clone https://github.com/Syakigrodan/TanyaMateri.git
cd TanyaMateri
npm install
cp .env.example .env.local
```

Isi `.env.local`:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `GEMINI_API_KEY` dan/atau `GROQ_API_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (opsional, diperlukan untuk fitur hapus akun permanen)

Jalankan skema database [`supabase/schema.sql`](./supabase/schema.sql) di SQL Editor Supabase, buat bucket storage privat bernama `materials`, lalu jalankan server pengembangan:

```bash
npm run dev
```

Buka `http://localhost:3000`.

## Pengujian & Verifikasi

```bash
node --experimental-strip-types --test src/lib/assistant.test.ts src/lib/quiz.test.ts
npx tsc --noEmit
npm run build
```

## Batasan & Disclaimer

- Membutuhkan setidaknya satu API key AI yang aktif (Gemini atau Groq) dan teks materi yang cukup (≥ 30 karakter).
- Kualitas ekstraksi OCR bergantung pada kejelasan foto/catatan tangan yang diunggah.
- Pembatasan jumlah soal/kartu dilakukan secara *best-effort* (hingga 200 item per permintaan API, dengan tombol tambah untuk ekspansi).
- Tanya Tutor hanya menjawab berdasarkan materi yang terhubung; Asisten TanyaMateri adalah panduan penggunaan aplikasi berbasis aturan (*rule-based*), bukan asisten percakapan umum.

## Lisensi

Dibuat untuk TanyaMateri. Pustaka dan dependensi pihak ketiga berada di bawah lisensi masing-masing.
