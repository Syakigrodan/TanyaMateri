import { CheckCircle2, Layers, MessageSquare, BookMarked } from 'lucide-react'

type BookSpec = {
  format: string
  title: string
  subtitle: string
  cover: string
  spine: string
  ribbon: string
  wrapperClass: string
}

const BOOKS: BookSpec[] = [
  {
    format: 'PDF',
    title: 'Basis Data',
    subtitle: 'Normalisasi & SQL',
    cover: '#C84B1D',
    spine: '#8E2E0C',
    ribbon: '#F2C14E',
    wrapperClass:
      'tm-book-1 left-[3%] top-[76px] z-10 h-[162px] w-[118px] sm:left-[6%] sm:top-[84px] sm:h-[204px] sm:w-[148px]',
  },
  {
    format: 'PPT',
    title: 'Statistika',
    subtitle: 'Uji Hipotesis',
    cover: '#25384F',
    spine: '#182536',
    ribbon: '#E06A3A',
    wrapperClass:
      'tm-book-2 left-1/2 top-[22px] z-20 -ml-[68px] h-[186px] w-[136px] sm:-ml-[86px] sm:top-[18px] sm:h-[234px] sm:w-[172px]',
  },
  {
    format: 'DOCX',
    title: 'Sistem Operasi',
    subtitle: 'Proses & Thread',
    cover: '#2E5A49',
    spine: '#1E3D31',
    ribbon: '#F2C14E',
    wrapperClass:
      'tm-book-3 right-[3%] top-[86px] z-10 h-[162px] w-[118px] sm:right-[6%] sm:top-[92px] sm:h-[204px] sm:w-[148px]',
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

        {/* Books stage */}
        <div className="relative mx-auto h-full w-full max-w-[480px]">
          {BOOKS.map((book) => (
            <div
              key={book.title}
              className={`absolute flex flex-col justify-between rounded-l-[6px] rounded-r-[12px] p-3.5 text-[#FBF8F2] transition-transform duration-300 sm:p-4 ${book.wrapperClass}`}
              style={{
                backgroundColor: book.cover,
                boxShadow: `6px 8px 0 ${book.spine}, 0 18px 28px rgba(15, 18, 24, 0.24), inset 10px 0 0 rgba(0, 0, 0, 0.16)`,
              }}
            >
              {/* Page edge highlight */}
              <span
                className="pointer-events-none absolute bottom-2 right-0 top-2 w-1 rounded-l-sm bg-[#FBF8F2]/25"
              />
              {/* Soft cover sheen */}
              <span
                className="pointer-events-none absolute right-3 top-3 h-10 w-10 rounded-full bg-white/10 sm:h-12 sm:w-12"
              />
              {/* Bookmark ribbon */}
              <span
                className="pointer-events-none absolute -bottom-4 right-4 h-7 w-3.5 sm:-bottom-5 sm:right-5 sm:h-8 sm:w-4"
                style={{
                  backgroundColor: book.ribbon,
                  clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 74%, 0 100%)',
                }}
              />

              <div className="flex items-center justify-between gap-1 pl-1.5">
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold tracking-wider text-white sm:text-[11px]">
                  {book.format}
                </span>
                <BookMarked size={14} strokeWidth={1.8} className="opacity-75" />
              </div>

              <div className="space-y-1 pl-1.5">
                <p className="font-display text-sm font-bold leading-tight text-white sm:text-lg">
                  {book.title}
                </p>
                <p className="text-[10px] text-white/75 sm:text-xs">{book.subtitle}</p>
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
