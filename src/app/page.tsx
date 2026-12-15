import Link from 'next/link'
import {
  FileUp,
  BookOpen,
  Layers,
  CircleCheck,
  MessageSquare,
  ChartNoAxesColumn,
  ChevronDown,
  ArrowRight,
  Sparkles,
} from 'lucide-react'
import { Logo } from '@/components/Mark'
import { ThemeToggle } from '@/components/ThemeToggle'
import { ScrollReveal } from '@/components/ScrollReveal'
import { Badge, Card, CardBody, Icon } from '@/components/ui'

const FEATURES = [
  {
    icon: FileUp,
    title: 'Unggah berbagai format',
    desc: 'PDF, slide PPT, dokumen DOCX, foto catatan/papan tulis (OCR), atau tempel teks langsung hingga 10MB.',
  },
  {
    icon: BookOpen,
    title: 'Ringkasan terstruktur',
    desc: 'Materi panjang dirangkum menjadi poin inti dan subtopik yang cepat dipindai sebelum ujian.',
  },
  {
    icon: Layers,
    title: 'Flashcard dua sisi',
    desc: 'Istilah dan konsep penting diubah menjadi kartu tanya-jawab yang bisa dibalik dan diulang.',
  },
  {
    icon: CircleCheck,
    title: 'Kuis 4 tipe soal',
    desc: 'Latihan pilihan ganda, benar/salah, isian singkat, dan esai lengkap dengan penjelasan jawaban.',
  },
  {
    icon: MessageSquare,
    title: 'Tanya tutor berbasis materi',
    desc: 'Ajukan pertanyaan langsung di halaman materi. Jawaban tutor merujuk pada isi materimu.',
  },
  {
    icon: ChartNoAxesColumn,
    title: 'Pantau progres belajar',
    desc: 'Riwayat skor kuis dan daftar topik yang masih lemah tercatat rapi agar tahu bagian mana yang diulang.',
  },
]

const STEPS = [
  {
    num: '01',
    title: 'Unggah materi kuliah',
    desc: 'Pilih file PDF, PPT, DOCX, foto catatan, atau tempel teks catatanmu.',
  },
  {
    num: '02',
    title: 'Pelajari ringkasan & kartu',
    desc: 'Baca poin kunci yang terstruktur dan latih ingatan dengan flashcard.',
  },
  {
    num: '03',
    title: 'Uji pemahaman & pantau',
    desc: 'Kerjakan kuis campuran, tanya tutor materi, dan lihat topik yang perlu diulang.',
  },
]

const FAQS = [
  {
    q: 'Format materi apa saja yang bisa diunggah?',
    a: 'Kamu bisa mengunggah PDF, PPT/PPTX, DOCX, gambar/foto catatan (diproses dengan OCR), atau menempelkan teks secara langsung. Batas ukuran file adalah 10MB.',
  },
  {
    q: 'Apakah jawaban tutor diambil dari sumber luar?',
    a: 'Tidak. Tutor di dalam halaman materi menjawab berdasarkan isi materi yang kamu unggah sehingga tetap fokus dan sesuai konteks kuliahmu.',
  },
  {
    q: 'Tipe soal apa saja yang tersedia di kuis?',
    a: 'Kuis mendukung pilihan ganda, benar/salah, isian singkat, esai, maupun mode campuran — lengkap dengan pembahasan untuk tiap soal.',
  },
  {
    q: 'Apakah skor dan progres belajarku tersimpan?',
    a: 'Ya. Setiap percobaan kuis tersimpan di halaman Progres, termasuk rata-rata skor dan topik yang masih perlu diulang.',
  },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-bg text-ink">
      <ScrollReveal />

      <header className="sticky top-0 z-30 border-b border-border bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 md:px-8">
          <Link href="/" className="inline-flex no-underline" aria-label="TanyaMateri beranda">
            <Logo size={36} />
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3" aria-label="Navigasi utama">
            <ThemeToggle />
            <Link
              href="/login"
              className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-surface px-3.5 text-sm font-medium text-ink no-underline transition-colors hover:bg-surface-alt"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="inline-flex h-10 items-center justify-center rounded-md bg-accent px-4 text-sm font-medium text-white no-underline shadow-sm transition-colors hover:bg-accent-hover"
            >
              Daftar gratis
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-10 md:px-8 md:pb-20 md:pt-16 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="reveal">
            <Badge tone="accent" className="mb-4">
              <Sparkles size={13} strokeWidth={1.8} aria-hidden="true" />
              Meja belajar editorial
            </Badge>
            <h1 className="font-display text-4xl font-bold leading-[1.12] tracking-tight text-ink sm:text-5xl">
              Ubah materi kuliah jadi <span className="text-accent">bahan belajar</span> yang mudah dipahami
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              Unggah catatan, PDF, atau slide. Dapatkan ringkasan terstruktur, flashcard, kuis 4 tipe soal, dan tutor AI yang menjawab langsung dari materimu.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-accent px-6 text-base font-medium text-white no-underline shadow-sm transition-colors hover:bg-accent-hover"
              >
                Coba sekarang
                <ArrowRight size={18} strokeWidth={1.8} aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-12 items-center justify-center rounded-md border border-border bg-surface px-6 text-base font-medium text-ink no-underline transition-colors hover:bg-surface-alt"
              >
                Masuk ke akun
              </Link>
            </div>

            <div className="mt-9 grid max-w-lg grid-cols-3 gap-4 border-t border-border pt-6">
              <div>
                <p className="font-display text-2xl font-bold text-ink">4 format</p>
                <p className="mt-0.5 text-xs text-muted">PDF, PPT, DOCX, foto</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-ink">4 alat</p>
                <p className="mt-0.5 text-xs text-muted">Ringkasan, kuis, kartu, tutor</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-ink">100%</p>
                <p className="mt-0.5 text-xs text-muted">Jawaban dari materimu</p>
              </div>
            </div>
          </div>

          {/* Typographic study desk card mockup (no decorative illustrations) */}
          <div className="reveal">
            <Card className="overflow-hidden shadow-md">
              <div className="flex items-center justify-between border-b border-border bg-surface-alt/70 px-5 py-3">
                <div className="flex items-center gap-2">
                  <Badge tone="accent">PDF</Badge>
                  <span className="truncate text-sm font-semibold text-ink">
                    Basis Data Relasional.pdf
                  </span>
                </div>
                <span className="text-xs text-muted">Ringkasan</span>
              </div>
              <CardBody className="space-y-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Poin Inti Materi
                  </p>
                  <div className="mt-2.5 space-y-2.5">
                    <div className="rounded-md border border-border bg-bg px-3.5 py-2.5">
                      <p className="text-sm font-medium text-ink">1. Normalisasi (1NF – 3NF)</p>
                      <p className="mt-0.5 text-xs text-muted">
                        Memecah tabel berulang untuk mencegah anomali ubah dan hapus data.
                      </p>
                    </div>
                    <div className="rounded-md border border-border bg-bg px-3.5 py-2.5">
                      <p className="text-sm font-medium text-ink">2. Primary &amp; Foreign Key</p>
                      <p className="mt-0.5 text-xs text-muted">
                        Menjaga integritas relasi antar entitas mahasiswa dan mata kuliah.
                      </p>
                    </div>
                    <div className="rounded-md border border-border bg-bg px-3.5 py-2.5">
                      <p className="text-sm font-medium text-ink">3. Join &amp; Agregasi SQL</p>
                      <p className="mt-0.5 text-xs text-muted">
                        Menggabungkan kolom terkait tanpa menduplikasi penyimpanan.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone="neutral">Pilihan ganda</Badge>
                    <Badge tone="neutral">Isian</Badge>
                    <Badge tone="success">Tutor siap</Badge>
                  </div>
                  <span className="text-xs font-medium text-accent">Siap diuji</span>
                </div>
              </CardBody>
            </Card>
          </div>
        </section>

        {/* Features */}
        <section className="border-t border-border bg-surface/50 py-14 md:py-20">
          <div className="mx-auto max-w-6xl px-4 md:px-8">
            <div className="reveal max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                Alat Belajar Lengkap
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold text-ink">
                Semua yang kamu perlu untuk benar-benar paham
              </h2>
              <p className="mt-2 text-sm text-muted sm:text-base">
                Satu meja kerja rapi untuk membaca ringkasan, berlatih soal, membalik kartu, dan bertanya pada tutor.
              </p>
            </div>

            <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <Card key={f.title} className="reveal transition-transform duration-[var(--dur-fast)] hover:-translate-y-0.5">
                  <CardBody>
                    <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-md bg-accent-soft text-accent">
                      <Icon icon={f.icon} size={20} />
                    </div>
                    <h3 className="font-display text-lg font-semibold text-ink">{f.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">{f.desc}</p>
                  </CardBody>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* 3 Steps */}
        <section className="border-t border-border py-14 md:py-20">
          <div className="mx-auto max-w-6xl px-4 md:px-8">
            <div className="reveal max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                Cara Kerja
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold text-ink">
                Cukup tiga langkah sederhana
              </h2>
            </div>

            <div className="mt-9 grid gap-4 md:grid-cols-3">
              {STEPS.map((s) => (
                <Card key={s.num} className="reveal bg-surface">
                  <CardBody>
                    <span className="font-display text-2xl font-bold text-accent">{s.num}</span>
                    <h3 className="mt-2 font-display text-lg font-semibold text-ink">{s.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">{s.desc}</p>
                  </CardBody>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="border-t border-border bg-surface/50 py-14 md:py-20">
          <div className="mx-auto max-w-3xl px-4 md:px-8">
            <div className="reveal text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                Pertanyaan Umum
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold text-ink">
                Hal yang sering ditanyakan
              </h2>
            </div>

            <div className="mt-8 space-y-3">
              {FAQS.map((item) => (
                <details
                  key={item.q}
                  className="reveal group rounded-lg border border-border bg-surface px-5 py-4"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-ink sm:text-base [&::-webkit-details-marker]:hidden">
                    <span>{item.q}</span>
                    <ChevronDown
                      size={18}
                      strokeWidth={1.8}
                      aria-hidden="true"
                      className="shrink-0 text-muted transition-transform duration-[var(--dur-fast)] group-open:rotate-180"
                    />
                  </summary>
                  <p className="mt-3 border-t border-border pt-3 text-sm leading-relaxed text-muted">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Band */}
        <section className="border-t border-border py-14 md:py-20">
          <div className="mx-auto max-w-4xl px-4 md:px-8">
            <div className="reveal rounded-xl border border-border bg-accent-soft px-6 py-10 text-center sm:px-10">
              <h2 className="font-display text-3xl font-bold text-ink">
                Siap belajar lebih fokus dari materimu sendiri?
              </h2>
              <p className="mx-auto mt-2.5 max-w-lg text-sm text-ink/80 sm:text-base">
                Buat akun gratis, unggah catatan kuliah pertamamu, dan mulai berlatih dalam hitungan menit.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link
                  href="/register"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-accent px-6 text-sm font-medium text-white no-underline shadow-sm transition-colors hover:bg-accent-hover"
                >
                  Daftar gratis
                  <ArrowRight size={16} strokeWidth={1.8} aria-hidden="true" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex h-11 items-center justify-center rounded-md border border-border bg-surface px-6 text-sm font-medium text-ink no-underline transition-colors hover:bg-surface-alt"
                >
                  Masuk
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-xs text-muted sm:flex-row md:px-8">
          <Logo size={26} />
          <p>© 2026 TanyaMateri. Alat bantu belajar berbasis materimu.</p>
        </div>
      </footer>
    </div>
  )
}
