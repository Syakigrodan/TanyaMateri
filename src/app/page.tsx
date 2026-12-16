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
  NotebookPen,
} from 'lucide-react'
import { Logo } from '@/components/Mark'
import { ThemeToggle } from '@/components/ThemeToggle'
import { ScrollReveal } from '@/components/ScrollReveal'
import { HeroBookStage } from '@/components/HeroBookStage'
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
    a: 'Ya. Setiap percobaan kuis tersimpan di halaman Progres, termasuk rata-rata skor, streak harian, dan topik yang masih perlu diulang.',
  },
]

const FORMATS = ['PDF', 'PPT / PPTX', 'DOCX', 'TXT / MD / CSV', 'Foto Catatan (OCR)']

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-bg text-ink">
      <ScrollReveal />

      <header className="sticky top-0 z-30 border-b border-border bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6 lg:px-10">
          <Link href="/" className="inline-flex shrink-0 no-underline" aria-label="TanyaMateri beranda">
            <Logo size={30} />
          </Link>

          <nav className="flex shrink-0 items-center gap-1.5 sm:gap-2.5" aria-label="Navigasi utama">
            <ThemeToggle />
            <Link
              href="/login"
              className="inline-flex h-10 items-center justify-center whitespace-nowrap rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-ink no-underline transition-colors hover:bg-surface-alt sm:px-3.5 sm:text-sm"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="inline-flex h-10 items-center justify-center whitespace-nowrap rounded-md bg-accent px-3 text-xs font-medium text-white no-underline shadow-sm transition-colors hover:bg-accent-hover sm:px-4 sm:text-sm"
            >
              Daftar gratis
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative border-b border-border/60">
          <div
            className="pointer-events-none absolute inset-0 opacity-60"
            style={{
              backgroundImage:
                'radial-gradient(circle at 12% 18%, var(--accent-soft) 0%, transparent 36%), radial-gradient(circle at 88% 20%, var(--surface-alt) 0%, transparent 34%)',
            }}
          />
          <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-12 pt-8 sm:px-6 md:pb-16 md:pt-14 lg:grid-cols-[1.06fr_0.94fr] lg:gap-12 lg:px-10">
            <div className="tm-hero-enter">
              <Badge tone="neutral" className="mb-4 border-accent/30 bg-surface text-ink">
                <NotebookPen size={13} strokeWidth={1.8} className="text-accent" aria-hidden="true" />
                Ruang belajar dari materimu
              </Badge>
              <h1 className="font-display text-3xl font-bold leading-[1.12] tracking-tight text-ink sm:text-5xl lg:text-[52px]">
                Ubah materi kuliah jadi <span className="text-accent">bahan belajar</span> yang mudah dipahami
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
                Unggah catatan, PDF, atau slide. Dapatkan ringkasan terstruktur, flashcard dua sisi, kuis 4 tipe soal, dan tutor yang menjawab langsung dari materimu.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/register"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-accent px-6 text-sm font-medium text-white no-underline shadow-sm transition-all hover:bg-accent-hover active:scale-[0.98] sm:text-base"
                >
                  Coba sekarang
                  <ArrowRight size={18} strokeWidth={1.8} aria-hidden="true" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex h-12 items-center justify-center rounded-md border border-border bg-surface px-6 text-sm font-medium text-ink no-underline transition-colors hover:bg-surface-alt sm:text-base"
                >
                  Masuk ke akun
                </Link>
              </div>

              <div className="mt-8 grid max-w-lg grid-cols-3 gap-3 border-t border-border pt-6 sm:gap-5">
                <div>
                  <p className="font-display text-xl font-bold text-ink sm:text-2xl">4 format</p>
                  <p className="mt-0.5 text-[11px] text-muted sm:text-xs">PDF, PPT, DOCX, foto</p>
                </div>
                <div>
                  <p className="font-display text-xl font-bold text-ink sm:text-2xl">4 alat</p>
                  <p className="mt-0.5 text-[11px] text-muted sm:text-xs">Ringkasan, kuis, kartu, tutor</p>
                </div>
                <div>
                  <p className="font-display text-xl font-bold text-ink sm:text-2xl">100%</p>
                  <p className="mt-0.5 text-[11px] text-muted sm:text-xs">Jawaban dari materimu</p>
                </div>
              </div>
            </div>

            <div className="tm-hero-enter">
              <HeroBookStage />
            </div>
          </div>

          {/* Supported formats strip */}
          <div className="relative border-t border-border/70 bg-surface/60">
            <div className="mx-auto flex max-w-7xl items-center gap-4 overflow-hidden px-4 py-3.5 sm:px-6 lg:px-10">
              <span className="shrink-0 text-xs font-semibold uppercase tracking-wider text-muted">
                Siap memproses materi dari
              </span>
              <div className="relative min-w-0 flex-1 overflow-hidden" aria-label="Format materi yang didukung">
                <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-surface/90 to-transparent" />
                <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-surface/90 to-transparent" />
                <div className="tm-marquee-track flex w-max items-center gap-2">
                  {[...FORMATS, ...FORMATS].map((fmt, i) => (
                    <span
                      key={`${fmt}-${i}`}
                      aria-hidden={i >= FORMATS.length}
                      className="inline-flex shrink-0 items-center rounded-full border border-border bg-bg px-3 py-1 text-xs font-medium text-ink/85"
                    >
                      {fmt}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="bg-surface/40 py-14 md:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
            <div className="reveal flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                  Alat Belajar Lengkap
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold text-ink">
                  Semua yang kamu perlu untuk benar-benar paham
                </h2>
              </div>
              <p className="max-w-md text-sm text-muted sm:text-base">
                Satu meja kerja rapi untuk membaca ringkasan, berlatih soal, membalik kartu, dan bertanya pada tutor.
              </p>
            </div>

            <div className="reveal-stagger mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <Card
                  key={f.title}
                  className="reveal group transition-all duration-[var(--dur-base)] hover:-translate-y-1 hover:border-accent/40 hover:shadow-md"
                >
                  <CardBody>
                    <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-md bg-accent-soft text-accent transition-transform duration-[var(--dur-fast)] group-hover:scale-105">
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
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
            <div className="reveal flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                  Cara Kerja
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold text-ink">
                  Cukup tiga langkah sederhana
                </h2>
              </div>
              <p className="max-w-md text-sm text-muted sm:text-base">
                Tidak perlu pengaturan rumit. Unggah file kuliahmu dan langsung mulai sesi belajar.
              </p>
            </div>

            <div className="reveal-stagger mt-9 grid gap-4 md:grid-cols-3">
              {STEPS.map((s) => (
                <Card
                  key={s.num}
                  className="reveal bg-surface transition-all duration-[var(--dur-base)] hover:-translate-y-0.5 hover:border-accent/40"
                >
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
        <section className="border-t border-border bg-surface/40 py-14 md:py-20">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12 lg:px-10">
            <div className="reveal">
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                Pertanyaan Umum
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold text-ink">
                Hal yang sering ditanyakan
              </h2>
              <p className="mt-2.5 max-w-md text-sm leading-relaxed text-muted sm:text-base">
                Masih ragu soal format file, cara kerja tutor, atau penyimpanan skor? Berikut ringkasannya.
              </p>
            </div>

            <div className="reveal-stagger space-y-3">
              {FAQS.map((item) => (
                <details
                  key={item.q}
                  className="reveal group rounded-lg border border-border bg-surface px-5 py-4 transition-colors hover:border-accent/40"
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
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
            <div className="reveal flex flex-col items-start justify-between gap-6 rounded-xl border border-border bg-accent-soft px-6 py-9 sm:px-10 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                  Siap belajar lebih fokus dari materimu sendiri?
                </h2>
                <p className="mt-2 text-sm text-ink/80 sm:text-base">
                  Buat akun gratis, unggah catatan kuliah pertamamu, dan mulai berlatih dalam hitungan menit.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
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
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-muted sm:flex-row sm:px-6 lg:px-10">
          <Logo size={26} />
          <p>© 2026 TanyaMateri. Alat bantu belajar berbasis materimu.</p>
        </div>
      </footer>
    </div>
  )
}
