import { CheckCircle2, Layers, MessageSquare, BookMarked } from 'lucide-react'

type BookSpec = {
  format: string
  title: string
  subtitle: string
  cover: string
  coverDeep: string
  spine: string
  ribbon: string
  accent: string
  wrapperClass: string
  rotate: string
}

const BOOKS: BookSpec[] = [
  {
    format: 'PDF',
    title: 'Materi Kamu',
    subtitle: 'Bebas topik apa saja',
    cover: '#C24A1A',
    coverDeep: '#A83A10',
    spine: '#7E2A0A',
    ribbon: '#F2C14E',
    accent: 'rgba(255,244,214,0.9)',
    wrapperClass:
      'tm-book-1 left-[2%] top-[82px] z-10 h-[170px] w-[124px] sm:left-[5%] sm:top-[92px] sm:h-[214px] sm:w-[154px]',
    rotate: 'rotate(-10deg)',
  },
  {
    format: 'PPT',
    title: 'Slide Kelas',
    subtitle: 'Poin penting & ringkasan',
    cover: '#22364E',
    coverDeep: '#192A3D',
    spine: '#111D2B',
    ribbon: '#E07A4A',
    accent: 'rgba(214,229,255,0.9)',
    wrapperClass:
      'tm-book-2 left-1/2 top-[18px] z-20 -ml-[72px] h-[194px] w-[142px] sm:-ml-[90px] sm:top-[14px] sm:h-[244px] sm:w-[178px]',
    rotate: 'rotate(2deg)',
  },
  {
    format: 'DOCX',
    title: 'Catatan Belajar',
    subtitle: 'Istilah & konsep kunci',
    cover: '#2C5A47',
    coverDeep: '#214638',
    spine: '#173126',
    ribbon: '#F2C14E',
    accent: 'rgba(220,245,232,0.9)',
    wrapperClass:
      'tm-book-3 right-[2%] top-[92px] z-10 h-[170px] w-[124px] sm:right-[5%] sm:top-[100px] sm:h-[214px] sm:w-[154px]',
    rotate: 'rotate(9deg)',
  },
]

export function HeroBookStage() {
  return (
    <div
      className="relative mx-auto w-full max-w-[540px] select-none"
      aria-hidden="true"
    >
      {/* Subtle desk surface & editorial grid */}
      <div className="relative h-[340px] w-full overflow-hidden rounded-2xl border border-border bg-surface/75 shadow-md sm:h-[430px]">
        <div
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{
            backgroundImage:
              'radial-gradient(circle at 22% 24%, var(--accent-soft) 0%, transparent 48%), radial-gradient(circle at 82% 76%, var(--surface-alt) 0%, transparent 52%)',
          }}
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage:
              'linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        {/* soft desk glow behind books */}
        <div className="pointer-events-none absolute left-1/2 top-[58%] h-24 w-[72%] -translate-x-1/2 rounded-full bg-ink/10 blur-2xl dark:bg-black/30" />

        {/* Books stage */}
        <div className="relative mx-auto h-full w-full max-w-[480px]">
          {BOOKS.map((book) => (
            <div
              key={book.title}
              className={`absolute ${book.wrapperClass}`}
            >
              <div
                className={`relative flex h-full w-full flex-col justify-between rounded-l-[5px] rounded-r-[13px] border border-white/10 p-3.5 text-[#FBF8F2] transition-transform duration-300 will-change-transform sm:p-4 ${book.rotate}`}
                style={{
                  background: `linear-gradient(165deg, ${book.cover} 0%, ${book.coverDeep} 100%)`,
                  boxShadow: `7px 10px 0 ${book.spine}, 0 20px 30px rgba(15, 18, 24, 0.26), inset 12px 0 0 rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.18)`,
                }}
              >
                {/* Spine edge */}
                <span className="pointer-events-none absolute bottom-0 left-0 top-0 w-[10px] rounded-l-[5px] bg-black/10 sm:w-[12px]" />
                <span className="pointer-events-none absolute bottom-2 left-[10px] top-2 w-px bg-white/15 sm:left-[12px]" />

                {/* Page edges */}
                <span className="pointer-events-none absolute bottom-2 right-0 top-2 w-[5px] rounded-l-[2px] bg-[#F7F2E8]/80 shadow-[-1px_0_0_rgba(0,0,0,0.08)]" />
                <span className="pointer-events-none absolute bottom-[10px] right-[5px] top-[10px] w-px bg-[#D8D0C0]/90" />
                <span className="pointer-events-none absolute bottom-3 right-[7px] top-3 w-px bg-[#D8D0C0]/70" />

                {/* Cover sheen */}
                <span className="pointer-events-none absolute right-4 top-4 h-14 w-14 rounded-full bg-white/10 blur-[1px] sm:h-16 sm:w-16" />
                <span className="pointer-events-none absolute inset-y-0 left-[18px] w-[18%] bg-gradient-to-r from-white/6 to-transparent" />

                {/* Bookmark ribbon */}
                <span
                  className="pointer-events-none absolute -bottom-4 right-5 h-8 w-[15px] drop-shadow-sm sm:-bottom-5 sm:right-6 sm:h-9 sm:w-4"
                  style={{
                    backgroundColor: book.ribbon,
                    clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 76%, 0 100%)',
                  }}
                />

                <div className="relative flex items-center justify-between gap-1 pl-3">
                  <span className="rounded-full border border-white/20 bg-white/14 px-2 py-0.5 text-[10px] font-bold tracking-[0.14em] text-white shadow-sm backdrop-blur-[1px] sm:text-[11px]">
                    {book.format}
                  </span>
                  <BookMarked size={14} strokeWidth={1.8} className="text-white/75" />
                </div>

                <div className="relative space-y-1.5 pl-3">
                  <span
                    className="block h-[3px] w-8 rounded-full"
                    style={{ backgroundColor: book.accent }}
                  />
                  <p className="font-display text-[15px] font-bold leading-[1.15] tracking-tight text-white sm:text-[20px]">
                    {book.title}
                  </p>
                  <p className="text-[10px] leading-snug text-white/78 sm:text-xs">{book.subtitle}</p>
                </div>
              </div>
            </div>
          ))}

          {/* Floating card: Quiz feedback */}
          <div className="tm-float-a absolute right-3 top-3 z-30 flex items-center gap-2.5 rounded-xl border border-[var(--success)]/25 bg-surface px-3 py-2 shadow-[0_10px_24px_rgba(17,17,17,0.10)] ring-1 ring-white/40 dark:bg-surface/95 dark:ring-white/5 sm:right-4 sm:top-5 sm:px-3.5 sm:py-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--success)]/14 text-[var(--success)] sm:h-8 sm:w-8">
              <CheckCircle2 size={16} strokeWidth={2} />
            </span>
            <div className="leading-tight">
              <p className="text-xs font-semibold text-ink sm:text-[13px]">Jawabanmu tepat</p>
              <p className="text-[10px] text-muted sm:text-[11px]">Pembahasan otomatis</p>
            </div>
          </div>

          {/* Floating card: Flashcard */}
          <div className="tm-float-b absolute bottom-3 left-3 z-30 flex items-center gap-2.5 rounded-xl border border-accent/20 bg-surface px-3 py-2 shadow-[0_10px_24px_rgba(17,17,17,0.10)] ring-1 ring-white/40 dark:bg-surface/95 dark:ring-white/5 sm:bottom-5 sm:left-4 sm:px-3.5 sm:py-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent sm:h-8 sm:w-8">
              <Layers size={16} strokeWidth={2} />
            </span>
            <div className="leading-tight">
              <p className="text-xs font-semibold text-ink sm:text-[13px]">Flashcard 2 sisi</p>
              <p className="text-[10px] text-muted sm:text-[11px]">Istilah &amp; definisi inti</p>
            </div>
          </div>

          {/* Floating card: Material tutor */}
          <div className="tm-float-c absolute bottom-3 right-3 z-30 flex items-center gap-2.5 rounded-xl border border-border bg-surface px-3 py-2 shadow-[0_10px_24px_rgba(17,17,17,0.10)] ring-1 ring-white/40 dark:bg-surface/95 dark:ring-white/5 sm:bottom-5 sm:right-4 sm:px-3.5 sm:py-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-alt text-ink sm:h-8 sm:w-8">
              <MessageSquare size={15} strokeWidth={2} />
            </span>
            <div className="leading-tight">
              <p className="text-xs font-semibold text-ink sm:text-[13px]">Tanya Tutor</p>
              <p className="text-[10px] text-muted sm:text-[11px]">Jawab dari materimu</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
