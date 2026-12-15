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
    keywords: ['unggah', 'upload', 'pdf', 'foto', 'ocr', 'gambar', 'scan', 'dokumen'],
    answer:
      'Untuk menambah materi, buka halaman Unggah lalu pilih file PDF, foto, atau dokumen. File diproses (termasuk OCR untuk gambar/PDF scan) lalu disimpan ke pustaka. Batas ukuran file adalah 10MB.',
    cta: { label: 'Unggah materi', href: '/app/upload' },
  },
  {
    keywords: ['ringkasan', 'summary', 'rangkuman'],
    answer:
      'Ringkasan dibuat otomatis dari isi materi yang kamu unggah. Buka materi dari Pustaka lalu lihat tab Ringkasan untuk membaca poin-poin pentingnya.',
    cta: { label: 'Buka pustaka', href: '/app/library' },
  },
  {
    keywords: ['kuis', 'quiz', 'latihan soal', 'soal'],
    answer:
      'Kuis dibuat dari materi yang kamu unggah untuk membantu latihan pemahaman. Buka materi lalu pilih tab Kuis untuk mulai mengerjakan.',
    cta: { label: 'Buka pustaka', href: '/app/library' },
  },
  {
    keywords: ['flashcard', 'kartu', 'hafalan'],
    answer:
      'Flashcard membantu mengingat konsep penting dari materi. Buka materi lalu pilih tab Flashcard untuk belajar dengan kartu tanya-jawab.',
    cta: { label: 'Buka pustaka', href: '/app/library' },
  },
  {
    keywords: ['tutor', 'tanya', 'chat materi', 'diskusi materi'],
    answer:
      'Untuk bertanya tentang isi materi tertentu, buka halaman materi tersebut lalu gunakan tab Tanya Tutor. Tutor menjawab berdasarkan isi materi yang kamu buka.',
    cta: { label: 'Buka pustaka', href: '/app/library' },
  },
  {
    keywords: ['progres', 'progress', 'kemajuan', 'statistik', 'belajar'],
    answer:
      'Halaman Progres menampilkan ringkasan aktivitas belajarmu, seperti materi yang dipelajari dan hasil latihan.',
    cta: { label: 'Lihat progres', href: '/app/progress' },
  },
  {
    keywords: ['akun', 'profil', 'profile', 'google', 'login', 'masuk', 'daftar'],
    answer:
      'Kamu bisa masuk dengan akun Google atau email. Pengaturan akun dan informasi profil bisa dilihat di halaman Profil.',
    cta: { label: 'Buka profil', href: '/app/profile' },
  },
  {
    keywords: ['dark', 'gelap', 'terang', 'tema', 'theme', 'mode'],
    answer:
      'Kamu bisa mengganti tema terang/gelap lewat tombol tema di sidebar (ikon matahari/bulan). Preferensi tema akan tersimpan di perangkatmu.',
  },
  {
    keywords: ['batas', 'ukuran', '10mb', 'limit', 'besar file'],
    answer:
      'Batas ukuran file unggahan adalah 10MB per materi. Jika file terlalu besar, coba kompres PDF atau unggah foto dengan resolusi lebih kecil.',
    cta: { label: 'Unggah materi', href: '/app/upload' },
  },
]

const FALLBACK: AssistantAnswer = {
  answer:
    'Aku bantu soal penggunaan aplikasi. Untuk pertanyaan isi materi, buka materi lalu pakai tab Tanya Tutor.',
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

  return FALLBACK
}
