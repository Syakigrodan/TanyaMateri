export type AssistantAnswer = {
  answer: string
  cta?: { label: string; href: string }
}

type Rule = {
  keywords: string[]
  answer: string
  cta?: { label: string; href: string }
}

const RULES: Rule[] = [
  {
    keywords: ['halo', 'hai', 'hi', 'hey', 'pagi', 'siang', 'sore', 'malam', 'assalam'],
    answer:
      'Halo! Aku asisten TanyaMateri. Aku bisa bantu cara pakai aplikasi (unggah materi, ringkasan, kuis, flashcard, progres), kasih tips belajar, atau jawab pertanyaan umum ringan. Kalau mau tanya isi materi kuliahmu, buka materi lalu pakai tab Tanya Tutor ya.',
  },
  {
    keywords: ['terima kasih', 'makasih', 'thanks', 'thank you', 'mantap'],
    answer:
      'Sama-sama! Kalau butuh bantuan pakai TanyaMateri lagi, tinggal tanya kapan saja.',
  },
  {
    keywords: ['cara belajar', 'tips belajar', 'belajar efektif', 'belajar yang baik', 'susah belajar', 'malas belajar'],
    answer:
      'Tips singkat: mulai dari ringkasan untuk paham gambaran besar, pakai flashcard untuk hafalan konsep, lalu uji diri dengan kuis. Ulangi bagian yang nilainya masih rendah. Di TanyaMateri, alurnya bisa: unggah materi → baca ringkasan → flashcard → kuis → cek progres.',
    cta: { label: 'Lihat progres', href: '/app/progress' },
  },
  {
    keywords: ['unggah', 'upload', 'pdf', 'foto', 'ocr', 'gambar', 'scan', 'dokumen', 'file'],
    answer:
      'Untuk menambah materi, buka halaman Unggah lalu pilih file PDF/PPT/DOCX/foto catatan, atau tempel teks. File diproses (termasuk OCR untuk gambar/PDF scan) lalu disimpan ke pustaka. Batas ukuran 10MB.',
    cta: { label: 'Unggah materi', href: '/app/upload' },
  },
  {
    keywords: ['ringkasan', 'summary', 'rangkuman', 'rangkum'],
    answer:
      'Ringkasan dibuat dari isi materi yang kamu unggah. Buka materi dari Pustaka lalu pilih tab Ringkasan untuk membuat atau membaca poin-poin pentingnya.',
    cta: { label: 'Buka pustaka', href: '/app/library' },
  },
  {
    keywords: ['kuis', 'quiz', 'latihan soal', 'soal'],
    answer:
      'Kuis dibuat dari materi yang kamu unggah (pilihan ganda, benar/salah, isian singkat, esai). Buka materi lalu pilih tab Kuis untuk mulai latihan.',
    cta: { label: 'Buka pustaka', href: '/app/library' },
  },
  {
    keywords: ['flashcard', 'kartu', 'hafalan'],
    answer:
      'Flashcard membantu mengingat konsep penting dari materi. Buka materi lalu pilih tab Flashcard untuk belajar dengan kartu tanya-jawab.',
    cta: { label: 'Buka pustaka', href: '/app/library' },
  },
  {
    keywords: ['tutor', 'tanya materi', 'chat materi', 'diskusi materi'],
    answer:
      'Untuk bertanya tentang isi materi tertentu, buka halaman materi tersebut lalu gunakan tab Tanya Tutor. Tutor akan menjawab berdasarkan isi materi yang kamu buka.',
    cta: { label: 'Buka pustaka', href: '/app/library' },
  },
  {
    keywords: ['progres', 'progress', 'kemajuan', 'statistik', 'nilai', 'skor'],
    answer:
      'Halaman Progres menampilkan ringkasan aktivitas belajarmu, materi yang dipelajari, skor kuis, dan topik yang perlu diulang.',
    cta: { label: 'Lihat progres', href: '/app/progress' },
  },
  {
    keywords: ['akun', 'profil', 'profile', 'google', 'login', 'masuk', 'daftar', 'password', 'sandi'],
    answer:
      'Kamu bisa masuk dengan akun Google atau email. Pengaturan akun dan informasi profil bisa dilihat di halaman Profil.',
    cta: { label: 'Buka profil', href: '/app/profile' },
  },
  {
    keywords: ['dark', 'gelap', 'terang', 'tema', 'theme', 'mode'],
    answer:
      'Kamu bisa mengganti tema terang/gelap lewat tombol tema (ikon matahari/bulan) di bagian atas. Preferensi tema tersimpan di perangkatmu.',
  },
  {
    keywords: ['batas', 'ukuran', '10mb', 'limit', 'besar file'],
    answer:
      'Batas ukuran file unggahan adalah 10MB per materi. Jika file terlalu besar, coba kompres PDF atau unggah foto dengan resolusi lebih kecil.',
    cta: { label: 'Unggah materi', href: '/app/upload' },
  },
  {
    keywords: ['buat materi', 'tambah materi', 'materi baru'],
    answer:
      'Untuk membuat/menambah materi baru, buka halaman Unggah, lalu pilih file atau tempel teks catatanmu. Setelah disimpan, kamu bisa langsung buat ringkasan, kuis, dan flashcard.',
    cta: { label: 'Unggah materi', href: '/app/upload' },
  },
]

function tryMath(question: string): string | null {
  const q = question.replace(/,/g, '.').trim()
  // Simple arithmetic like "1+2", "berapa 10 * 5", "hitung 8/2"
  const m = q.match(/(-?\d+(?:\.\d+)?)\s*([\+\-\*x×\/÷])\s*(-?\d+(?:\.\d+)?)/)
  if (!m) return null
  const a = parseFloat(m[1])
  const op = m[2]
  const b = parseFloat(m[3])
  let result: number | null = null
  if (op === '+') result = a + b
  else if (op === '-') result = a - b
  else if (op === '*' || op === 'x' || op === '×') result = a * b
  else if (op === '/' || op === '÷') result = b === 0 ? null : a / b
  if (result === null || !Number.isFinite(result)) return null
  const pretty = Number.isInteger(result) ? String(result) : result.toFixed(4).replace(/\.?0+$/, '')
  return `Hasilnya ${pretty}. Kalau ini bagian dari materi kuliahmu, kamu juga bisa unggah materi matematikanya supaya bisa dibuat ringkasan, latihan soal, dan tanya tutor dari materimu.`
}

const FALLBACK: AssistantAnswer = {
  answer:
    'Aku bisa bantu seputar penggunaan TanyaMateri (unggah materi, ringkasan, kuis, flashcard, progres, akun/tema) dan pertanyaan umum ringan. Untuk pertanyaan tentang isi materi kuliahmu, buka materi yang relevan lalu pakai tab Tanya Tutor agar jawabannya sesuai materimu.',
  cta: { label: 'Buka pustaka', href: '/app/library' },
}

export function answerAssistant(question: string): AssistantAnswer {
  const q = question.toLowerCase().trim()
  if (!q) return FALLBACK

  for (const rule of RULES) {
    if (rule.keywords.some((k) => q.includes(k))) {
      return { answer: rule.answer, ...(rule.cta ? { cta: rule.cta } : {}) }
    }
  }

  const math = tryMath(q)
  if (math) {
    return { answer: math, cta: { label: 'Unggah materi', href: '/app/upload' } }
  }

  // Study/subject general question without known material context
  if (/(apa itu|jelaskan|definisi|contoh|rumus|bagaimana cara)/.test(q)) {
    return {
      answer:
        'Pertanyaan itu terkait isi pelajaran/materi. Kalau materinya sudah kamu unggah, buka materinya lalu gunakan tab Tanya Tutor supaya jawabannya berdasarkan materimu. Kalau belum, unggah materinya dulu ya.',
      cta: { label: 'Buka pustaka', href: '/app/library' },
    }
  }

  return FALLBACK
}
