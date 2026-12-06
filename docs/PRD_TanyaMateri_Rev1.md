# PRD: TanyaMateri — Revisi 1

**Mata kuliah:** Interaksi Manusia & Komputer (IMK)
**Kategori:** Pembelajaran
**Platform:** Web responsif (desktop dan smartphone)
**Status dokumen:** Revisi 1 — 24 November 2026

---

## Ringkasan revisi dari versi sebelumnya

| Bagian | Sebelumnya | Sesudah revisi |
|---|---|---|
| Cakupan materi | Difokuskan ke satu mata kuliah (statistika / pemrograman dasar) | **Semua mata kuliah dan semua jenis materi** dapat dipakai dalam satu akun |
| Pembeda | Spesialisasi mata kuliah | **Material-agnostic** + **loop penjelasan adaptif** saat pengguna salah menjawab |
| F1 Unggah materi | PDF, PPT, teks | PDF, PPT/PPTX, DOCX, teks (wajib); gambar/foto dan URL (tambahan) |
| Target pengguna | Mahasiswa S1 umum | Mahasiswa S1 dari berbagai program studi, dengan banyak format materi sekaligus |
| Evaluasi | Empat tugas uji | Ditambah uji lintas format dan uji penjelasan ulang setelah jawaban salah |
| Posisi produk | Tutor AI (terkesan pendamping belajar) | **Alat bantu belajar (utility)**; Tutor AI tetap ada sebagai fungsi |

---

## 1. Ringkasan Produk

TanyaMateri adalah **alat bantu belajar (utility) berbasis AI** untuk mahasiswa. Pengguna mengunggah materi kuliah apa pun—slide, catatan, dokumen, atau foto papan tulis—lalu alat mengubahnya menjadi ringkasan, kuis, flashcard, dan sesi tanya jawab dengan Tutor AI.

Posisinya adalah **alat**, bukan platform sosial, kelas online, atau pengganti dosen: pengguna memasukkan materi dan langsung mendapatkan keluaran yang siap dipakai. Fitur Tutor AI tetap dipertahankan sebagai salah satu fungsi alat, bukan sebagai karakter pendamping.

Aplikasi **tidak dibatasi pada mata kuliah tertentu**. Semua mata kuliah dan semua jenis materi bisa dikelola dalam satu akun yang sama.

**Masalah:** mahasiswa mengumpulkan materi dari banyak mata kuliah dalam format yang berbeda-beda (PDF, PPT, catatan, foto). Mereka kesulitan mengubah semua materi itu menjadi bahan belajar yang siap dipakai, tidak tahu harus mulai dari mana, dan tidak punya tempat bertanya di luar jam kuliah.

**Tujuan produk:** menjadi satu alat untuk mengubah materi apa pun menjadi paket belajar yang cepat dipahami, terarah, dan bisa diulang—tanpa perlu aplikasi berbeda untuk tiap mata kuliah.

**Pembeda produk:**

1. **Material-agnostic:** satu alur yang sama untuk semua mata kuliah dan jenis materi. Tidak ada pilihan "mata kuliah" yang membatasi isi.
2. **Loop penjelasan adaptif:** saat pengguna salah menjawab, tutor menjelaskan ulang dengan bahasa dan contoh yang lebih sederhana, lalu topik itu muncul lagi sebagai rekomendasi pengulangan.
3. **Cepat sampai ke hasil pertama:** dari selesai unggah sampai ringkasan pertama tampil kurang dari 2 menit.

> Pembeda ini sengaja dipilih karena kategori "tutor AI + ringkasan PDF" sudah umum. Fokus pada keragaman materi dan kualitas penjelasan ulang membuat aplikasi tetap relevan untuk semua mata kuliah.

---

## 2. Tujuan dan Indikator Keberhasilan

| Tujuan | Indikator |
|---|---|
| Pengguna cepat paham materi | Ringkasan dari satu file dihasilkan dalam kurang dari 2 menit |
| Berbagai jenis materi bisa diolah | Responden berhasil mengolah minimal 3 format berbeda (mis. PDF, PPT, teks/gambar) dalam uji usability |
| Antarmuka mudah dipakai | Minimal 80% responden berhasil menyelesaikan tugas utama tanpa bantuan |
| Pengguna merasa terbantu | Skor kepuasan rata-rata minimal 4 dari 5 |
| Fitur AI berguna | Jawaban tutor dinilai jelas dan relevan oleh responden, termasuk penjelasan ulang setelah jawaban salah |

> Angka di atas masih usulan awal, sesuaikan setelah riset pengguna.

---

## 3. Target Pengguna

**Pengguna utama:** mahasiswa S1 dari berbagai program studi yang belajar mandiri memakai slide, catatan, dan dokumen kuliah.

**Karakteristik:**

- Terbiasa memakai smartphone dan laptop
- Waktu belajar terbatas, biasanya mendekati ujian atau tugas
- Materinya tersebar dalam beberapa format dan dari beberapa mata kuliah
- Sering bingung dengan istilah di materi
- Menginginkan cara belajar yang cepat

**Persona sementara:**

- **Nama:** Syaki, 20 tahun, mahasiswa semester 5
- **Kebiasaan:** menyimpan slide, catatan, dan foto papan tulis di HP serta laptop; belajar malam hari menjelang ujian
- **Masalah:** materinya banyak dan formats campur, tidak tahu bagian mana yang penting, malu bertanya ke dosen
- **Harapan:** satu tempat untuk semua materinya, dengan ringkasan singkat dan latihan soal untuk mengecek pemahaman

---

## 4. Kebutuhan Pengguna

1. Memahami materi dengan cepat tanpa membaca semua slide
2. Memasukkan materi dari berbagai format dalam satu akun
3. Menguji pemahaman lewat latihan soal
4. Mendapat penjelasan ulang dengan bahasa yang lebih sederhana
5. Mengetahui topik mana yang masih lemah
6. Mengakses materi dari HP maupun laptop

---

## 5. Lingkup Fitur

### 5.1 Must Have

| Kode | Fitur | Deskripsi |
|---|---|---|
| F1 | Unggah materi | Unggah PDF, PPT/PPTX, DOCX, atau tempel teks catatan. Nama materi bebas, tidak perlu memilih mata kuliah |
| F2 | Ringkasan otomatis | AI membuat ringkasan per topik dari isi materi |
| F3 | Kuis otomatis | AI membuat minimal 5 soal pilihan ganda dari materi |
| F4 | Tutor AI | Tanya jawab lewat chat, jawaban berdasarkan isi materi yang diunggah |
| F5 | Penjelasan ulang adaptif | Jika salah menjawab, AI menjelaskan dengan bahasa dan contoh lebih sederhana, lalu topik itu ditandai untuk diulang |
| F6 | Login dan akun | Daftar dan masuk agar materi dan skor tersimpan |

### 5.2 Should Have

| Kode | Fitur | Deskripsi |
|---|---|---|
| F7 | Flashcard | AI membuat kartu istilah dan definisi |
| F8 | Dashboard progres | Menampilkan topik yang sudah dikuasai dan yang perlu diulang, dikelompokkan per materi lintas mata kuliah |
| F9 | Pustaka materi | Daftar semua materi yang pernah diunggah, bisa dicari berdasarkan nama |
| F10 | Materi gambar/foto | Unggah foto papan tulis atau tangkapan layar, teks diambil dengan OCR |

### 5.3 Nice to Have

- Unggah materi lewat tautan/URL
- Mode gelap
- Pengingat jadwal belajar
- Ekspor ringkasan ke PDF

### 5.4 Di Luar Lingkup

- Pembayaran dan langganan
- Forum atau fitur sosial
- Aplikasi mobile native (cukup web responsif)
- Pemilihan atau filter mata kuliah sebagai pembatas materi

---

## 6. Alur Pengguna (User Flow)

1. Pengguna membuka aplikasi lalu masuk atau daftar
2. Di beranda, pengguna memilih **Unggah Materi**
3. Pengguna memilih file (PDF/PPT/DOCX) atau menempel teks, lalu memberi nama materi (nama bebas, tidak ada pilihan mata kuliah)
4. Sistem mengekstrak teks dan memprosesnya; pengguna melihat indikator loading yang jelas
5. Pengguna memilih mode: **Ringkasan**, **Kuis**, **Flashcard**, atau **Tanya Tutor**
6. Di mode kuis, pengguna menjawab dan langsung melihat hasil. Jika salah, muncul penjelasan ulang yang lebih sederhana
7. Skor dan topik yang perlu diulang tersimpan, lalu dashboard progres diperbarui

---

## 7. Kebutuhan Fungsional

| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-01 | Sistem menerima file PDF, PPT/PPTX, DOCX, dan teks langsung | Tinggi |
| FR-02 | Sistem menampilkan ringkasan dari materi | Tinggi |
| FR-03 | Sistem membuat minimal 5 soal kuis per materi | Tinggi |
| FR-04 | Sistem menampilkan hasil dan penjelasan setelah pengguna menjawab | Tinggi |
| FR-04b | Sistem menampilkan penjelasan ulang dengan contoh lebih sederhana saat jawaban salah, lalu menandai topik tersebut | Tinggi |
| FR-05 | Sistem menyediakan chat tanya jawab terkait materi | Tinggi |
| FR-06 | Sistem mendukung registrasi dan login | Tinggi |
| FR-07 | Sistem menyimpan riwayat materi dan skor | Sedang |
| FR-08 | Sistem menampilkan dashboard progres lintas materi | Sedang |
| FR-09 | Sistem membuat flashcard dari materi | Sedang |
| FR-10 | Sistem menerima gambar/foto dan mengekstrak teks dengan OCR | Sedang |

---

## 8. Kebutuhan Non-Fungsional

- **Usability:** tugas utama bisa diselesaikan dalam beberapa langkah tanpa tutorial panjang
- **Responsif:** nyaman dipakai di layar HP dan laptop
- **Aksesibilitas:** kontras warna cukup, font terbaca, tombol cukup besar
- **Performa:** proses ekstraksi dan AI menampilkan indikator loading yang jelas, termasuk saat memproses gambar
- **Keamanan:** file hanya bisa diakses pemiliknya, API key AI disimpan di server dan tidak pernah dikirim ke browser
- **Konsistensi:** warna, ikon, dan tata letak seragam di semua halaman, tidak berubah berdasarkan jenis materi

---

## 9. Prinsip Desain (acuan evaluasi HCI)

- Visibilitas status sistem (loading, berhasil, gagal harus jelas)
- Kesesuaian dengan dunia nyata (bahasa mudah dipahami mahasiswa, tidak bergantung pada istilah mata kuliah tertentu)
- Kontrol dan kebebasan pengguna (bisa batal, kembali, ulang)
- Konsistensi dan standar
- Pencegahan kesalahan (konfirmasi sebelum hapus materi)
- Estetika dan desain minimalis
- Bantuan saat terjadi kesalahan (pesan error jelas dan memberi solusi, misalnya format tidak didukung)

---

## 10. Arsitektur dan Tech Stack

| Lapisan | Teknologi |
|---|---|
| Frontend | Next.js (React) |
| Backend | Next.js API routes |
| Database, login, penyimpanan file | Supabase |
| AI utama | Gemini (termasuk kemampuan membaca gambar untuk OCR) |
| AI cadangan | Grok |

**Alur data singkat:**

1. Pengguna mengunggah file di frontend
2. File disimpan di Supabase Storage, teks diekstrak oleh API route (OCR dipakai jika input berupa gambar)
3. API route memanggil layanan AI (Gemini dulu) dengan teks materi
4. Hasil (ringkasan, kuis, jawaban) dikirim ke frontend dan disimpan di database

**Tabel utama (rancangan awal):**

| Tabel | Isi |
|---|---|
| users | Data akun (dikelola Supabase Auth) |
| materials | Materi yang diunggah (judul, format, file, teks hasil ekstraksi) |
| summaries | Ringkasan per materi |
| quizzes | Soal kuis dan kunci jawaban |
| quiz_attempts | Jawaban, skor, dan topik yang salah |
| chat_messages | Riwayat tanya jawab dengan tutor |

---

## 11. Rencana Integrasi AI

| Fitur | Peran AI | Catatan |
|---|---|---|
| Ringkasan | Merangkum materi menjadi poin-poin per topik | Keluaran dibatasi pada isi materi, apa pun mata kuliahnya |
| Kuis | Membuat soal, opsi jawaban, kunci, dan penjelasan | Format keluaran JSON agar mudah ditampilkan |
| Tutor | Menjawab pertanyaan berdasarkan materi | Jika di luar materi, AI memberi tahu pengguna |
| Penjelasan ulang | Menyederhanakan penjelasan saat pengguna salah | Bahasa dan contoh disesuaikan dengan topik yang salah, bukan dengan mata kuliah tertentu |
| Ekstraksi gambar | Membaca teks dari foto/tangkapan layar | Memakai kemampuan vision Gemini |

### Strategi model AI: Gemini utama, Grok cadangan

- **Default dan prioritas:** semua permintaan AI dikirim ke Gemini terlebih dahulu
- **Pindah otomatis:** jika Gemini mengembalikan error limit (kuota habis atau terlalu banyak permintaan), API route otomatis mengulang permintaan yang sama ke Grok
- **Kembali ke Gemini:** permintaan berikutnya tetap dicoba ke Gemini lebih dulu
- **Lapisan penghubung:** dibuat satu fungsi pemanggil AI di server, sehingga fitur lain tidak perlu tahu model mana yang dipakai
- **Pemberitahuan ke pengguna:** jika kedua model gagal, tampilkan pesan yang jelas dan sarankan mencoba lagi nanti
- **Catatan biaya:** Gemini punya free tier dengan batas pemakaian. API Grok tidak punya free tier permanen, jadi cadangan ini hanya berjalan selama ada kredit di akun xAI. Jika kredit tidak ada, aplikasi tetap berfungsi tetapi hanya mengandalkan Gemini

---

## 12. Rencana Evaluasi

- **Metode:** uji usability dengan 5 sampai 10 responden (mahasiswa dari program studi berbeda)
- **Tugas uji:**
  1. Unggah materi PDF dan buat ringkasan
  2. Unggah materi dalam format berbeda (PPT, DOCX, teks, atau gambar)
  3. Kerjakan kuis, sengaja jawab salah satu soal, lalu baca penjelasan ulang
  4. Bertanya ke tutor AI tentang isi materi
- **Data:** keberhasilan tugas, waktu pengerjaan, jumlah kesalahan, jumlah format yang berhasil diolah, kuesioner kepuasan (skala 1 sampai 5), komentar
- **Tindak lanjut:** hasil evaluasi dipakai untuk revisi desain (iterasi)

---

## 13. Jadwal

| Tahap | Keterangan | Target |
|---|---|---|
| Rancangan UI dan prototipe | Figma, frame desktop dan mobile, diekspor PDF | Pekan ini, mengikuti batas pengumpulan prototipe di bawah |
| Prototipe (PDF) | Dikumpulkan ke Gdrive kelas | 23 atau 24 November 2026, pukul 21.00 |
| Presentasi prototipe | Dalam bentuk PowerPoint | 24 atau 25 November 2026 |
| Aplikasi interaktif dan laporan (PDF) | Dikumpulkan ke Gdrive kelas | 18 atau 19 Januari 2027, pukul 21.00 |
| Presentasi tugas akhir | Demo aplikasi interaktif | 19 atau 20 Januari 2027 |

Format nama file: `Nama Kelompok_Kelas_Nama Tugas`

**Catatan:** pada tahap prototipe (November), fitur AI cukup digambarkan lewat alur dan tampilan. Integrasi AI sungguhan dikerjakan pada tugas akhir (Januari).

---

## 14. Risiko

| Risiko | Dampak | Antisipasi |
|---|---|---|
| Waktu prototipe sempit | Prototipe kurang matang | Fokus pada fitur Must Have |
| Responden sulit dikumpulkan | Evaluasi kurang kuat | Mulai cari responden sejak awal |
| Kuota Gemini habis | Fitur AI terhenti | Pindah otomatis ke Grok, batasi panjang input |
| Kredit Grok tidak tersedia | Cadangan tidak berjalan | Tampilkan pesan jelas, batasi pemakaian per pengguna |
| Jawaban AI kurang akurat | Pengguna salah paham | Batasi jawaban pada isi materi, beri tombol laporkan |
| Format baru tidak terbaca / kualitas ekstraksi berbeda-beda | Proses gagal atau ringkasan meleset | Batasi ukuran file, daftar format yang jelas di UI, tampilkan pesan error yang memberi solusi |
| Terlalu banyak format menambah beban development | Fitur Should Have tidak selesai | Prioritaskan PDF, PPT, DOCX, dan teks; gambar/foto masuk tahap berikutnya |
| Jawaban AI keluar dari konteks materi karena materinya beragam | Tutor menyesatkan | Prompt menegaskan menjawab hanya dari materi yang diunggah, dengan tombol laporkan |

---

## 15. Keputusan desain yang masih bisa diubah

- **Posisi produk: alat bantu belajar (utility), bukan teman belajar atau platform.** Alasan: sesuai bentuk produk yang dimaksud kelompok; Tutor AI tetap ada sebagai fungsi, bukan persona.
- **Tidak ada pemilihan atau filter mata kuliah.** Materi dikelompokkan berdasarkan nama materi dan topik, bukan mata kuliah. Alasan: sesuai keputusan bahwa semua mata kuliah bisa dipakai, dan mengurangi langkah sebelum pengguna sampai ke hasil.
- **Format wajib:** PDF, PPT/PPTX, DOCX, dan teks. **Format tambahan:** gambar/foto dengan OCR dan URL. Alasan: menjaga prototype dan implementasi pertama tetap selesai, sambil tetap menjanjikan "semua jenis materi".
- **OCR memakai kemampuan vision Gemini**, tanpa library OCR terpisah. Alasan: mengurangi dependency, tapi perlu diuji akurasinya pada foto papan tulis.
- **Pembeda dipindah ke material-agnostic + penjelasan adaptif.** Alasan: kategori tutor AI sudah ramai, jadi pembeda lama (satu mata kuliah) tidak dipakai lagi.

---

*Dokumen ini diperbarui seiring hasil riset pengguna dan evaluasi.*
