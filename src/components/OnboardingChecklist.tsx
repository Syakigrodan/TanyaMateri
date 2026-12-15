import Link from 'next/link'
import { CheckCircle2, Circle, ArrowRight } from 'lucide-react'
import { Card, CardBody, Progress } from '@/components/ui'

type Props = {
  materialCount: number
  attemptCount: number
}

export function OnboardingChecklist({ materialCount, attemptCount }: Props) {
  const hasMaterial = materialCount > 0
  const hasAttempt = attemptCount > 0

  const steps = [
    {
      label: 'Unggah materi kuliah pertama',
      hint: 'PDF, PPT, DOCX, foto catatan, atau teks.',
      done: hasMaterial,
      href: '/app/upload',
      cta: 'Unggah',
    },
    {
      label: 'Baca ringkasan & balik flashcard',
      hint: 'Buka materi dari pustaka untuk membuat ringkasan.',
      done: hasMaterial,
      href: '/app/library',
      cta: 'Pustaka',
    },
    {
      label: 'Kerjakan kuis pertama',
      hint: 'Uji pemahaman dan simpan skor ke halaman progres.',
      done: hasAttempt,
      href: '/app/library',
      cta: 'Mulai kuis',
    },
  ]

  const doneCount = steps.filter((s) => s.done).length

  return (
    <Card className="mb-6">
      <CardBody className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              Mulai cepat
            </p>
            <h2 className="mt-0.5 font-display text-lg font-semibold text-ink">
              Daftar langkah belajarmu ({doneCount}/3 selesai)
            </h2>
          </div>
          <div className="w-full sm:w-44">
            <Progress value={doneCount} max={3} />
          </div>
        </div>

        <ul className="grid gap-2.5 sm:grid-cols-3">
          {steps.map((step) => (
            <li
              key={step.label}
              className={`flex flex-col justify-between gap-3 rounded-md border p-3.5 ${
                step.done ? 'border-border bg-surface-alt/60' : 'border-border bg-bg'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {step.done ? (
                  <CheckCircle2
                    size={18}
                    strokeWidth={1.8}
                    className="mt-0.5 shrink-0 text-[var(--success)]"
                    aria-hidden="true"
                  />
                ) : (
                  <Circle
                    size={18}
                    strokeWidth={1.8}
                    className="mt-0.5 shrink-0 text-muted"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0">
                  <p
                    className={`text-sm font-medium ${
                      step.done ? 'text-muted line-through' : 'text-ink'
                    }`}
                  >
                    {step.label}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">{step.hint}</p>
                </div>
              </div>
              {!step.done && (
                <Link
                  href={step.href}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-accent no-underline hover:text-accent-hover"
                >
                  {step.cta}
                  <ArrowRight size={13} strokeWidth={1.8} aria-hidden="true" />
                </Link>
              )}
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  )
}
