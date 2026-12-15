# TanyaMateri

Aplikasi web belajar untuk mahasiswa Indonesia. Unggah materi kuliah, lalu dapatkan ringkasan, kuis, flashcard, dan tutor AI yang jawabannya hanya berdasarkan materi yang kamu unggah.

## Identitas visual & tema

Desain **Editorial Study Desk** mengutamakan keterbacaan materi kuliah dan fokus tanpa gangguan visual:

- **Tipografi:** `Source Serif 4` untuk judul/display + `DM Sans` untuk antarmuka dan teks bacaan.
- **Palet Light:** cream `#F3EEE3` (latar), ivory `#FBF8F2` (permukaan), ink `#111111` (teks), burnt orange `#D9541E` (aksen utama).
- **Palet Dark:** hitam kebiruan `#0F1218` (latar), biru tua gelap `#171C26` (permukaan), cream `#F3EEE3` (teks), burnt orange `#E06A3A` (aksen).
- **Theme toggle:** tombol ganti tema terang/gelap di header, sidebar, dan halaman profil (disimpan di `localStorage`, dengan default mengikuti `prefers-color-scheme` tanpa flash saat muat halaman).
- **Aksesibilitas & motion:** seluruh animasi (toast, shimmer skeleton, progress ring/bar, transisi soal kuis, flip flashcard 3D) menghormati `prefers-reduced-motion`.

## Fitur

### Fitur utama (P0)

- **Upload materi:** PDF, PPT/PPTX, DOCX, TXT/MD/CSV, atau foto catatan (PNG/JPG/WEBP), serta tempel teks langsung lewat area drag-and-drop.
- **Ekstraksi teks & OCR:** teks diekstrak saat upload; gambar/foto dibaca dengan OCR (Tesseract.js).
- **Ringkasan:** ringkasan poin-poin dan topik dari materi dengan pengaturan tingkat detail & format.
- **Kuis & koreksi:** generate kuis tipe `mc`, `true_false`, `short_answer`, `essay`, atau `campuran` (jumlah 3–30, mode langsung per soal atau kumpulkan di akhir) + penjelasan sederhana.
- **Flashcard:** kartu belajar bolak-balik 3D dari istilah/konsep penting (jumlah & gaya dapat diatur).
- **Tutor materi (RAG) vs Asisten aplikasi:**
  - **Tanya Tutor (di halaman materi):** tanya jawab berbasis isi materi yang terhubung ke `/api/materials/[id]/chat`.
  - **Asisten TanyaMateri (floating bubble kanan-bawah):** bantuan penggunaan aplikasi (FAQ navigasi, unggah, kuis, tema gelap) secara lokal tanpa mengganggu fokus belajar.
- **Pustaka & Dashboard:** daftar materi terbaru, kartu "Lanjutkan belajar", pencarian judul, dan rekomendasi materi yang perlu diulang.
- **Progres & Profil:** ring skor rata-rata, streak harian (zona waktu WIB), riwayat percobaan kuis, topik lemah per materi dengan tautan ulang, dan preferensi akun.

### Fitur tambahan (P1)

- **Command Palette (`Ctrl+K` / `Cmd+K`):** pencarian cepat materi dan lompat antar halaman dari mana saja di dalam aplikasi.
- **Onboarding checklist:** panduan 3 langkah untuk pengguna baru (unggah materi → baca ringkasan/flashcard → kerjakan kuis pertama).
- **Filter & urutkan pustaka:** filter tipe file (`PDF`, `PPT`, `DOCX`, `Foto`, `Teks`) dan pengurutan (`Terbaru`, `Terlama`, `Judul A–Z`) dengan skeleton loading.
- **Salin ringkasan & toast:** salin ringkasan materi ke clipboard disertai notifikasi toast konsisten.
- **Shortcut keyboard:** `Enter` untuk kirim chat tutor (`Shift+Enter` untuk baris baru), panah kiri/kanan pada tab materi, dan `Esc` untuk menutup panel/modal.

### Backlog PRD (P2 — belum diimplementasikan)

- Berbagi tautan publik / kode kuis, ekspor PDF, timer mode ujian penuh, penjadwalan *spaced repetition*, folder/tag bersarang, catatan/highlight inline, pengingat belajar, kolaborasi, serta impor URL/YouTube/Google Drive/audio.

## Stack

- Next.js 14 (App Router) + React 18 + TypeScript
- Tailwind CSS + CSS Variables (light/dark tokens) + `lucide-react`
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
3. Buat Storage bucket bernama `materials` (private). Aplikasi mengakses file lewat server-side/user session sesuai RLS.

### 5. Jalankan & Verifikasi
```bash
npm run dev
```
Buka `http://localhost:3000`.

Untuk menjalankan unit test, pengecekan tipe, dan build produksi:

```bash
node --experimental-strip-types --test src/lib/assistant.test.ts src/lib/quiz.test.ts
npx tsc --noEmit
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

Pastikan URL Supabase Auth redirect/callback sesuai domain Vercel (`/auth/callback`).

## Catatan / batasan

- Fitur AI butuh minimal salah satu API key (Gemini/Groq) dan teks materi yang cukup (>= 30 karakter).
- Kualitas OCR tergantung kejelasan foto/catatan.
- Jawaban tutor di workspace dibatasi pada konteks materi yang diunggah (bukan jawaban umum bebas), sedangkan Asisten mengambang hanya menjawab bantuan penggunaan aplikasi.
- API key AI hanya dipakai di server-side (route handlers), tidak diekspos ke browser.
