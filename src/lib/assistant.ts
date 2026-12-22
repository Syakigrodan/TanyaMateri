export type AssistantAnswer = {
  answer: string
  cta?: { label: string; href: string }
}

type Rule = {
  keywords: string[]
  answer: string
  cta?: { label: string; href: string }
}

function includesAny(q: string, words: string[]) {
  return words.some((k) => q.includes(k))
}

function hasNumberAtLeast(q: string, min: number) {
  const nums = q.match(/\d+/g)?.map((n) => Number(n)) || []
  return nums.some((n) => n >= min)
}

const RULES: Rule[] = [
  {
    keywords: ['halo', 'hai', 'hi', 'hey', 'pagi', 'siang', 'sore', 'malam', 'assalam'],
    answer:
      'Halo! Aku asisten TanyaMateri. Aku bisa bantu cara pakai aplikasi ini: unggah materi, ringkasan, kuis, flashcard, Tanya Tutor, progres, reset hasil, sampai pengaturan akun/tema. Tanyakan apa saja seputar penggunaan TanyaMateri.',
  },
  {
    keywords: ['terima kasih', 'makasih', 'thanks', 'thank you', 'mantap', 'oke makasih'],
    answer:
      'Sama-sama! Kalau ada yang bingung saat pakai TanyaMateri, tinggal tanya lagi.',
  },
  {
    keywords: ['fitur', 'bisa apa', 'apa saja', 'fungsi aplikasi', 'buat apa', 'kegunaan'],
    answer:
      'TanyaMateri membantu belajar dari materi yang kamu unggah. Fitur utamanya: Ringkasan (poin penting), Kuis (PG/benar-salah/isian/esai, bisa dinilai), Flashcard (kartu hafalan), Tanya Tutor (tanya jawab berdasarkan isi materi), dan Progres (nilai & topik yang perlu diulang). Kamu juga bisa unggah beberapa file jadi satu paket materi.',
    cta: { label: 'Buka pustaka', href: '/app/library' },
  },
  {
    keywords: ['cara pakai', 'cara menggunakan', 'mulai', 'pakai aplikasi', 'gunakan aplikasi', 'alur'],
    answer:
      'Alur singkatnya: 1) Unggah materi (PDF/PPT/DOCX/foto/teks, bisa multi-file jadi 1 paket). 2) Buka materinya dari Pustaka. 3) Pilih tab Ringkasan/Kuis/Flashcard/Tanya Tutor sesuai kebutuhan. 4) Cek hasil belajarmu di Progres.',
    cta: { label: 'Unggah materi', href: '/app/upload' },
  },
  {
    keywords: ['reset', 'hapus ringkasan', 'hapus kuis', 'hapus flashcard', 'hapus chat', 'bersihkan', 'buat ulang', 'ulang dari awal'],
    answer:
      'Bisa reset per fitur atau sekaligus. Per fitur: buka tab terkait lalu klik Pengaturan (Ringkasan/Kuis/Flashcard) atau tombol Bersihkan chat di tab Tanya Tutor, lalu pilih Hapus/Buat ulang. Untuk reset sekaligus: klik tombol "Reset set belajar" di halaman materi, lalu centang yang mau dihapus (ringkasan/flashcard/draf kuis/riwayat chat/riwayat nilai). Riwayat nilai kuis default tidak ikut dihapus supaya progres aman.',
    cta: { label: 'Buka pustaka', href: '/app/library' },
  },
  {
    keywords: ['paket', 'gabung', 'beberapa file', 'multi file', 'lebih dari satu file', 'banyak file', '10 file', '1-10'],
    answer:
      'Bisa. Saat unggah, kamu bisa pilih beberapa file sekaligus (mis. sampai 10 file) dan jadikan satu paket materi/set belajar. Ringkasan, kuis, flashcard, dan tutor akan memakai gabungan isi paket itu.',
    cta: { label: 'Unggah materi', href: '/app/upload' },
  },
  {
    keywords: ['format', 'support file', 'tipe file', 'ppt', 'pptx', 'docx', 'pdf', 'png', 'jpg', 'jpeg', 'webp'],
    answer:
      'Format yang didukung: PDF, PPT/PPTX, DOC/DOCX, TXT/MD, dan gambar (PNG/JPG/WEBP). Kamu juga bisa tempel teks manual. Batas ukuran 10MB per file.',
    cta: { label: 'Unggah materi', href: '/app/upload' },
  },
  {
    keywords: ['gambar', 'visual', 'diagram', 'grafik', 'bagan', 'ilustrasi', 'soal bergambar'],
    answer:
      'Bisa (best-effort). Untuk kuis, sistem bisa pakai gambar dari materi yang diunggah; kalau gambar tidak ada tapi kamu minta visual, AI bisa mencoba membuat diagram/grafik SVG sederhana yang relevan. Untuk ringkasan/flashcard, tulis instruksi minta visual/diagram lalu sistem akan coba membuat visual SVG relevan; kalau tidak bisa, akan ada peringatan jujur. Catatan: gambar tertanam di PPTX/DOCX dicoba diekstrak otomatis, PDF tertanam belum otomatis?kalau perlu, unggah screenshot PNG/JPG/WEBP.',
    cta: { label: 'Buka pustaka', href: '/app/library' },
  },
  {
    keywords: ['unggah', 'upload', 'ocr', 'scan', 'dokumen', 'file', 'catatan'],
    answer:
      'Untuk menambah materi: buka Unggah ? pilih file atau tempel teks ? beri nama (opsional) ? klik "Simpan & proses". File teks/PDF/PPT/DOCX akan diekstrak; gambar/PDF scan diproses OCR. Setelah selesai, materi masuk ke Pustaka dan bisa dibuat ringkasan/kuis/flashcard.',
    cta: { label: 'Unggah materi', href: '/app/upload' },
  },
  {
    keywords: ['ringkasan', 'summary', 'rangkuman', 'rangkum'],
    answer:
      'Ringkasan dibuat dari isi materi. Buka materi ? tab Ringkasan ? Pengaturan untuk pilih tingkat detail/format/instruksi (bisa minta visual/diagram) ? Buat ringkasan. Kamu juga bisa buat ulang atau hapus ringkasan dari Pengaturan.',
    cta: { label: 'Buka pustaka', href: '/app/library' },
  },
  {
    keywords: ['flashcard', 'kartu', 'hafalan'],
    answer:
      'Flashcard membantu mengingat konsep penting. Buka materi ? tab Flashcard ? Pengaturan untuk atur jumlah, jenis kartu (istilah-definisi, tanya-jawab, konsep-contoh, rumus/fakta; bisa campur), dan instruksi ? Buat flashcard. Bisa tambah kartu, buat ulang, atau hapus dari Pengaturan.',
    cta: { label: 'Buka pustaka', href: '/app/library' },
  },
  {
    keywords: ['tutor', 'tanya materi', 'chat materi', 'diskusi materi'],
    answer:
      'Tanya Tutor dipakai untuk bertanya tentang isi materi tertentu. Buka materi dari Pustaka lalu pilih tab Tanya Tutor. Jawaban tutor akan berdasarkan isi materi yang kamu buka (bukan materi lain). Riwayat chat bisa dibersihkan dengan tombol "Bersihkan chat".',
    cta: { label: 'Buka pustaka', href: '/app/library' },
  },
  {
    keywords: ['progres', 'progress', 'kemajuan', 'statistik', 'nilai', 'skor', 'streak'],
    answer:
      'Halaman Progres menampilkan ringkasan aktivitas belajar: jumlah materi, percobaan kuis, rata-rata skor, streak latihan harian (hari berturut-turut kamu menyelesaikan kuis), dan topik yang perlu diulang.',
    cta: { label: 'Lihat progres', href: '/app/progress' },
  },
  {
    keywords: ['akun', 'profil', 'profile', 'google', 'login', 'masuk', 'daftar', 'password', 'sandi', 'logout', 'keluar'],
    answer:
      'Kamu bisa masuk dengan Google atau email/password. Pengaturan akun ada di halaman Profil (termasuk info akun dan keluar). Jika belum punya akun, daftar dulu dari halaman Daftar.',
    cta: { label: 'Buka profil', href: '/app/profile' },
  },
  {
    keywords: ['dark', 'gelap', 'terang', 'tema', 'theme', 'mode'],
    answer:
      'Kamu bisa mengganti tema terang/gelap lewat tombol tema (ikon matahari/bulan) di bagian atas aplikasi. Preferensi tema tersimpan di perangkatmu.',
  },
  {
    keywords: ['batas', 'ukuran', '10mb', 'limit', 'besar file', 'maksimal file'],
    answer:
      'Batas ukuran unggahan adalah 10MB per file. Jika file terlalu besar, kompres PDF-nya atau unggah screenshot/foto dengan resolusi lebih kecil. Untuk jumlah soal/flashcard, tidak ada batas keras di UI; sistem memproses bertahap dan memberi peringatan jika perlu.',
    cta: { label: 'Unggah materi', href: '/app/upload' },
  },
  {
    keywords: ['buat materi', 'tambah materi', 'materi baru'],
    answer:
      'Untuk menambah materi baru: buka Unggah, pilih file atau tempel teks, lalu Simpan & proses. Setelah tersimpan, buka materinya untuk membuat ringkasan, kuis, flashcard, atau bertanya ke Tutor.',
    cta: { label: 'Unggah materi', href: '/app/upload' },
  },
  {
    keywords: ['cara belajar', 'tips belajar', 'belajar efektif', 'belajar yang baik', 'susah belajar', 'malas belajar'],
    answer:
      'Tips singkat: mulai dari Ringkasan untuk paham gambaran besar, pakai Flashcard untuk hafalan konsep, lalu uji diri dengan Kuis. Ulangi bagian yang nilainya masih rendah dan cek Progres. Di TanyaMateri alurnya: unggah materi ? ringkasan ? flashcard ? kuis ? progres.',
    cta: { label: 'Lihat progres', href: '/app/progress' },
  },
]

function tryMath(question: string): string | null {
  const q = question.replace(/,/g, '.').trim()
  const m = q.match(/(-?\d+(?:\.\d+)?)\s*([\+\-\*x?\/?])\s*(-?\d+(?:\.\d+)?)/)
  if (!m) return null
  const a = parseFloat(m[1])
  const op = m[2]
  const b = parseFloat(m[3])
  let result: number | null = null
  if (op === '+') result = a + b
  else if (op === '-') result = a - b
  else if (op === '*' || op === 'x' || op === '?') result = a * b
  else if (op === '/' || op === '?') result = b === 0 ? null : a / b
  if (result === null || !Number.isFinite(result)) return null
  const pretty = Number.isInteger(result) ? String(result) : result.toFixed(4).replace(/\.?0+$/, '')
  return `Hasilnya ${pretty}. Kalau ini bagian dari materi kuliahmu, kamu bisa unggah materinya lalu pakai Tanya Tutor/kuis untuk latihan dari materi tersebut.`
}

const FALLBACK: AssistantAnswer = {
  answer:
    'Aku asisten TanyaMateri. Aku bisa bantu seputar penggunaan aplikasi ini: upload materi, ringkasan, kuis, flashcard, Tanya Tutor, progres, reset/hapus hasil, akun/tema, dan tips pakai fitur. Coba tanya lebih spesifik, misalnya: "cara buat kuis 50 soal", "cara reset ringkasan", "bisa ulang kuis kalau nilai belum maksimal?", atau "format file apa yang didukung".',
  cta: { label: 'Buka pustaka', href: '/app/library' },
}

const APP_KEYWORDS = [
  'tanyamateri','aplikasi','fitur','materi','upload','unggah','ringkasan','rangkuman','kuis','quiz','soal','flashcard','kartu',
  'tutor','chat materi','progres','progress','streak','nilai','skor','akun','profil','login','daftar','password','sandi','tema',
  'dark','gelap','terang','reset','hapus','bersihkan','paket','file','pdf','ppt','pptx','docx','gambar','visual','ocr','pustaka',
  'library','pengaturan','setting','buat ulang','tambah soal','tambah kartu','riwayat','set belajar','bahasa','navigasi','tab'
]

function isAppRelated(q: string) {
  return includesAny(q, APP_KEYWORDS)
}

function isOutOfScope(q: string) {
  if (isAppRelated(q)) return false
  // greetings/smalltalk handled earlier; treat other substantive questions as out-of-scope for this app assistant
  const generalSignals = /(siapa|kapan|dimana|di mana|berapa umur|presiden|menteri|ibu kota|ibukota|berita|cuaca|harga|saham|crypto|politik|sejarah dunia|resep|obat|diagnosa|coding|kode program|javascript|python|lirik|film|lagu|gosip|pacar|curhat|agama|cerpen|puisi|translate|terjemahkan|buatkan|tolong buat)/i
  return generalSignals.test(q) || q.split(/\s+/).length >= 3
}

export function answerAssistant(question: string): AssistantAnswer {
  const raw = question.trim()
  const q = raw.toLowerCase().replace(/\s+/g, ' ')
  if (!q) return FALLBACK

  // Specific: reset/hapus hasil belajar
  if (includesAny(q, ['reset', 'hapus', 'bersihkan', 'hapus riwayat', 'mulai ulang']) && includesAny(q, ['ringkasan', 'kuis', 'quiz', 'flashcard', 'kartu', 'chat', 'tutor', 'riwayat', 'set belajar', 'hasil', 'draf', 'nilai', 'progres belajar'])) {
    return {
      answer:
        'Bisa. Ada 2 cara: (1) Per fitur (paling aman) ? buka materi lalu tab terkait: Ringkasan/Kuis/Flashcard punya tombol Pengaturan untuk Hapus/Buat ulang, dan tab Tanya Tutor punya tombol "Bersihkan chat". Hapus draf kuis tidak menghapus riwayat nilai. (2) Reset sekaligus ? klik tombol "Reset set belajar" di halaman materi, lalu centang yang mau dihapus (ringkasan, flashcard, draf kuis, riwayat chat, atau riwayat nilai). Riwayat nilai default tidak dicentang agar progres aman.',
      cta: { label: 'Buka pustaka', href: '/app/library' },
    }
  }

  // Specific: ulangi/retake kuis karena nilai belum maksimal
  if (includesAny(q, ['kuis', 'quiz', 'soal', 'nilai', 'skor']) && includesAny(q, ['ulang', 'ulangi', 'pengulangan', 'remedial', 'coba lagi', 'kerjakan lagi', 'belum maksimal', 'kurang maksimal', 'nilai kurang', 'perbaiki nilai', 'ulang nilai', 'retake', 're-take', 'mengulang'])) {
    return {
      answer:
        'Bisa. Untuk mengulang kuis/latihan di TanyaMateri:\n- Kerjakan ulang soal yang sama: klik "Reset jawaban" di tab Kuis, jawab lagi, lalu klik "Selesaikan & simpan nilai" supaya nilai baru tersimpan.\n- Buat soal baru dari materi yang sama: klik "Buat kuis baru" (atau buka Pengaturan untuk atur jumlah/tipe/mode/instruksi dulu).\n- Tambah soal: klik "Tambah soal" jika kamu ingin melanjutkan set soal.\nRiwayat percobaan dan skor bisa dilihat di halaman Progres.',
      cta: { label: 'Lihat progres', href: '/app/progress' },
    }
  }

  // Specific: jumlah/batas soal kuis
  if (includesAny(q, ['kuis', 'quiz', 'soal']) && (includesAny(q, ['lebih dari', 'lebih banyak', 'jumlah soal', 'berapa soal', 'berapa banyak soal', 'maks', 'maksimal soal', 'batas soal', 'limit soal', 'minimal', 'sampai', 'bisa minta', 'bikin 50', 'buat 50', 'buat 100']) || hasNumberAtLeast(q, 20))) {
    return {
      answer:
        'Bisa. Saat ini tidak ada batas keras jumlah soal kuis di UI (kamu bisa minta lebih dari 50, misalnya 100). Untuk jumlah besar, sistem membuat soal secara bertahap agar stabil. Kalau materi pendek atau AI berhenti lebih awal, akan muncul peringatan dan kamu bisa klik "Tambah soal" untuk melanjutkan. Caranya: buka materi -> tab Kuis -> Pengaturan -> isi Jumlah soal -> Buat kuis.',
      cta: { label: 'Buka pustaka', href: '/app/library' },
    }
  }

  // Specific: jumlah flashcard
  if (includesAny(q, ['flashcard', 'kartu']) && (includesAny(q, ['lebih dari', 'lebih banyak', 'jumlah kartu', 'berapa kartu', 'berapa banyak kartu', 'maks', 'maksimal kartu', 'batas kartu', 'limit', 'sampai', 'bikin 50', 'buat 50', 'buat 100']) || hasNumberAtLeast(q, 20))) {
    return {
      answer:
        'Bisa. Jumlah flashcard juga tidak dibatasi keras di UI. Untuk jumlah besar, sistem membuat kartu bertahap; kalau materi pendek atau AI berhenti lebih awal, akan ada peringatan dan kamu bisa klik "Tambah kartu". Caranya: buka materi -> tab Flashcard -> Pengaturan -> isi Jumlah kartu -> Buat flashcard.',
      cta: { label: 'Buka pustaka', href: '/app/library' },
    }
  }

  // Specific: kuis general
  if (includesAny(q, ['kuis', 'quiz', 'latihan soal', 'soal'])) {
    return {
      answer:
        'Kuis dibuat dari materi yang kamu unggah. Tipe soal bisa dipilih (pilihan ganda, benar/salah, isian singkat, esai, atau campuran). Caranya: buka materi -> tab Kuis -> Pengaturan (atur jumlah, tipe, mode, instruksi opsional) -> Buat kuis. Kamu juga bisa Acak urutan, Reset jawaban, Tandai ragu, dan tambah soal. Nilai tersimpan saat klik "Selesaikan & simpan nilai".',
      cta: { label: 'Buka pustaka', href: '/app/library' },
    }
  }

  for (const rule of RULES) {
    if (rule.keywords.some((k) => q.includes(k))) {
      return { answer: rule.answer, ...(rule.cta ? { cta: rule.cta } : {}) }
    }
  }

  const math = tryMath(q)
  if (math) {
    return { answer: math, cta: { label: 'Unggah materi', href: '/app/upload' } }
  }

  if (isOutOfScope(q)) {
    return {
      answer:
        'Maaf, aku adalah asisten bantuan TanyaMateri, jadi fokusku membantu penggunaan aplikasi ini (unggah materi, ringkasan, kuis, flashcard, Tanya Tutor, progres, reset, akun/tema). Untuk pertanyaan di luar aplikasi/di luar materi kamu, aku tidak bisa menjawabnya secara akurat di sini. Jika pertanyaanmu terkait isi pelajaran, unggah materinya lalu gunakan tab Tanya Tutor agar jawabannya sesuai materimu.',
      cta: { label: 'Buka pustaka', href: '/app/library' },
    }
  }

  if (/(apa itu|jelaskan|definisi|contoh|rumus|bagaimana cara|kenapa|mengapa|cara)/.test(q)) {
    return {
      answer:
        'Kalau pertanyaan itu tentang isi pelajaran/materi, buka materi yang relevan lalu pakai tab Tanya Tutor supaya jawabannya berdasarkan materimu. Kalau pertanyaanmu tentang cara pakai aplikasi TanyaMateri, sebutkan fitur yang kamu maksud (mis. upload, ringkasan, kuis, flashcard, reset, progres, akun).',
      cta: { label: 'Buka pustaka', href: '/app/library' },
    }
  }

  return FALLBACK
}
