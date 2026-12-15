# TanyaMateri

Aplikasi web belajar untuk mahasiswa Indonesia. Unggah materi kuliah, lalu dapatkan ringkasan, kuis, flashcard, dan tutor AI yang jawabannya hanya berdasarkan materi yang kamu unggah.

## Fitur (MVP Revamp B)

- **F1 Upload materi**: PDF, PPT/PPTX, DOCX, TXT/MD/CSV, atau foto catatan (PNG/JPG/WEBP). Bisa juga tempel teks langsung.
- **F2 Ekstraksi teks**: teks diekstrak saat upload; gambar/foto dibaca dengan OCR (Tesseract.js).
- **F3 Ringkasan**: ringkasan poin-poin/topik dari materi (pengaturan kedalaman & format).
- **F4 Kuis**: generate kuis dari materi dengan tipe `mc`, `true_false`, `short_answer`, `essay`, atau `campuran` (jumlah 3–30, mode langsung/akhir).
- **F5 Koreksi & penjelasan**: nilai otomatis (MC/Benar-Salah/Isian singkat deterministik; esai dinilai berbasis kecocokan jawaban) + penjelasan sederhana.
- **F6 Flashcard**: kartu bolak-balik dari istilah/konsep penting (jumlah & gaya bisa diatur).
- **F7 Tutor chat (RAG)**: tanya jawab dengan konteks materi; jawaban dibatasi ke isi materi.
- **F8 Riwayat/progres**: daftar materi, riwayat attempt kuis, skor, dan topik yang perlu diulang.
- **F9 Hapus materi**: hapus materi beserta data turunannya (ringkasan/kuis/flashcard/chat/attempt).
- **Akun**: register/login dengan Supabase Auth, data materi pribadi per user (RLS).

## Stack

- Next.js 14 (App Router) + React 18 + TypeScript
- Tailwind/CSS (styling custom)
- Supabase (Auth + Postgres + Storage)
- Gemini (utama) + Groq (fallback) untuk fitur AI, dipanggil server-side

## Setup lokal

### 1. Prasyarat
- Node.js 18+ (disarankan 20+)
- Akun Supabase
- API key Gemini dan/atau Groq

### 2. Install
```bash
npm install
```

### 3. Environment variable
Salin `.env.example` menjadi `.env.local`, lalu isi nilainya:

```bash
copy .env.example .env.local   # Windows
# cp .env.example .env.local   # macOS/Linux
```

Isi:
- `NEXT_PUBLIC_SUPABASE_URL` — URL project Supabase
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — anon key Supabase
- `GEMINI_API_KEY` — API key Gemini (opsional jika pakai Groq)
- `GROQ_API_KEY` — API key Groq (fallback/alternatif)
- `GEMINI_MODEL` / `GROQ_MODEL` — opsional, override model default

> Jangan commit `.env.local`.

### 4. Setup Supabase
1. Buat project Supabase.
2. Jalankan SQL schema: buka SQL Editor Supabase, lalu jalankan isi [`supabase/schema.sql`](./supabase/schema.sql).
3. Buat Storage bucket bernama `materials` (private). Policy akses mengikuti kebutuhan app; aplikasi mengakses lewat server-side/user session sesuai RLS.

### 5. Jalankan
```bash
npm run dev
```
Buka `http://localhost:3000`.

## Build

```bash
npm run test   # kalau ada script test; untuk tes domain kuis:
node --experimental-strip-types --test src/lib/quiz.test.ts

npm run build
npm run start
```

## Deploy ke Vercel

1. Push repo ke GitHub.
2. Import project di Vercel.
3. Set Environment Variables di Vercel (sama seperti `.env.local`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `GEMINI_API_KEY` dan/atau `GROQ_API_KEY`
   - opsional: `GEMINI_MODEL`, `GROQ_MODEL`
4. Deploy.

Pastikan URL Supabase/Auth redirect/callback sesuai domain Vercel (`/auth/callback`).

## Catatan / batasan

- Tidak ada import URL/YouTube/Google Drive/audio, share kode kuis, ekspor PDF, dark mode, timer ujian, atau pengingat (di luar cakupan MVP).
- Fitur AI butuh minimal salah satu API key (Gemini/Groq) dan teks materi yang cukup (>= 30 karakter).
- Kualitas OCR tergantung kejelasan foto/catatan.
- Jawaban tutor dibatasi konteks materi yang diunggah (bukan jawaban umum bebas).
- API key AI hanya dipakai di server-side (route handlers), tidak diekspos ke browser.
