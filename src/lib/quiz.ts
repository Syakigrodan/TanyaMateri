export type QuizType = 'mc' | 'essay' | 'true_false' | 'short_answer'

export type QuizQuestion = {
  type: QuizType
  question: string
  options?: string[]
  answer_index?: number
  answer?: boolean
  sample_answer?: string
  keywords?: string[]
  explanation: string
  topic: string
  points: number
}

export function normalizeText(s: string): string {
  return (s || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u00C0-\u024F\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function defaultPoints(type: QuizType): number {
  return type === 'essay' ? 20 : 10
}

function parseBoolean(value: unknown): boolean | undefined {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const v = value.trim().toLowerCase()
    if (v === 'true') return true
    if (v === 'false') return false
  }
  return undefined
}

function deriveKeywords(sampleAnswer: string): string[] {
  const tokens = normalizeText(sampleAnswer).split(' ').filter(t => t.length > 3)
  const seen = new Set<string>()
  const out: string[] = []
  for (const t of tokens) {
    if (!seen.has(t)) {
      seen.add(t)
      out.push(t)
    }
  }
  return out
}

function normalizeKeywords(raw: unknown, sampleAnswer: string): string[] {
  if (Array.isArray(raw)) {
    const seen = new Set<string>()
    const kws: string[] = []
    for (const k of raw) {
      if (typeof k !== 'string') continue
      const trimmed = k.trim()
      if (!trimmed) continue
      const key = trimmed.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      kws.push(trimmed)
    }
    if (kws.length > 0) return kws
  }
  return deriveKeywords(sampleAnswer)
}

export function normalizeQuestion(raw: any, preferredType?: QuizType | 'campuran'): QuizQuestion | null {
  const question = typeof raw?.question === 'string' ? raw.question.trim() : ''
  if (!question) return null

  const rawType = typeof raw?.type === 'string' ? raw.type : undefined
  let type: QuizType
  if (preferredType && preferredType !== 'campuran') {
    type = preferredType
  } else if (
    rawType === 'mc' ||
    rawType === 'essay' ||
    rawType === 'true_false' ||
    rawType === 'short_answer'
  ) {
    type = rawType
  } else {
    type = 'mc'
  }

  const points =
    typeof raw?.points === 'number' && Number.isFinite(raw.points) && raw.points > 0
      ? raw.points
      : defaultPoints(type)

  const base: QuizQuestion = {
    type,
    question,
    explanation: typeof raw?.explanation === 'string' ? raw.explanation : '',
    topic: typeof raw?.topic === 'string' ? raw.topic : '',
    points,
  }

  if (type === 'mc') {
    const options =
      Array.isArray(raw?.options) && raw.options.filter((o: unknown) => typeof o === 'string').length >= 2
        ? raw.options.filter((o: unknown): o is string => typeof o === 'string')
        : ['A', 'B', 'C', 'D']
    const rawIndex = typeof raw?.answer_index === 'number' && Number.isFinite(raw.answer_index) ? raw.answer_index : 0
    const answer_index = Math.min(Math.max(0, Math.trunc(rawIndex)), options.length - 1)
    return { ...base, options, answer_index }
  }

  if (type === 'true_false') {
    let answer = parseBoolean(raw?.answer)
    if (answer === undefined) {
      const idx = raw?.answer_index
      if (idx === 0 || idx === '0') answer = true
      else if (idx === 1 || idx === '1') answer = false
    }
    return { ...base, answer: answer ?? false }
  }

  if (type === 'short_answer') {
    const sample_answer = typeof raw?.sample_answer === 'string' ? raw.sample_answer : ''
    const keywords = normalizeKeywords(raw?.keywords, sample_answer)
    return { ...base, sample_answer, keywords }
  }

  // essay
  const sample_answer = typeof raw?.sample_answer === 'string' ? raw.sample_answer : ''
  return { ...base, sample_answer }
}

function meaningfulTokens(s: string): string[] {
  return normalizeText(s).split(' ').filter(t => t.length > 2)
}

function keywordPresent(answerNorm: string, keyword: string): boolean {
  const k = normalizeText(keyword)
  if (!k) return false
  // If keyword normalizes to a single token, match as token presence; if phrase, match as substring.
  if (k.includes(' ')) return answerNorm.includes(k)
  const tokens = answerNorm.split(' ').filter(Boolean)
  return tokens.includes(k)
}

export function gradeAnswer(q: QuizQuestion, userAnswer: unknown): { correct: boolean; earned: number; points: number } {
  const points = q.points

  if (q.type === 'mc') {
    const correctIndex = typeof q.answer_index === 'number' ? q.answer_index : 0
    const given =
      typeof userAnswer === 'number'
        ? userAnswer
        : typeof userAnswer === 'string' && userAnswer.trim() !== ''
          ? Number(userAnswer)
          : NaN
    const correct = Number.isFinite(given) && given === correctIndex
    return { correct, earned: correct ? points : 0, points }
  }

  if (q.type === 'true_false') {
    const expected = typeof q.answer === 'boolean' ? q.answer : false
    const given = parseBoolean(userAnswer)
    const correct = given !== undefined && given === expected
    return { correct, earned: correct ? points : 0, points }
  }

  if (q.type === 'short_answer') {
    const answerRaw = typeof userAnswer === 'string' ? userAnswer : userAnswer == null ? '' : String(userAnswer)
    const answerNorm = normalizeText(answerRaw)
    if (!answerNorm) return { correct: false, earned: 0, points }

    const sampleNorm = normalizeText(q.sample_answer || '')
    const keywords = Array.isArray(q.keywords) ? q.keywords : []

    const sampleMatch = sampleNorm.length > 0 && answerNorm.includes(sampleNorm)
    const keywordHits = keywords.filter(k => keywordPresent(answerNorm, k)).length
    const keywordTotal = keywords.length
    const keywordRatio = keywordTotal > 0 ? keywordHits / keywordTotal : 0

    if (sampleMatch || (keywordTotal > 0 && keywordRatio >= 0.6)) {
      return { correct: true, earned: points, points }
    }

    const sampleTokens = meaningfulTokens(q.sample_answer || '')
    const answerTokens = meaningfulTokens(answerRaw)
    const sampleTokenSet = new Set(sampleTokens)
    let sharedMeaningful = 0
    for (const t of answerTokens) {
      if (sampleTokenSet.has(t)) sharedMeaningful++
    }

    if ((keywordTotal > 0 && keywordRatio >= 0.3) || sharedMeaningful >= 3) {
      const earned = Math.round(points * 0.7 * 100) / 100
      return { correct: earned >= Math.round(points * 0.7 * 100) / 100, earned, points }
    }

    return { correct: false, earned: 0, points }
  }

  // essay: length heuristic (>=30 chars full, >=10 chars 0.7, >0 chars 0.4)
  const answerRaw = typeof userAnswer === 'string' ? userAnswer : userAnswer == null ? '' : String(userAnswer)
  const trimmed = answerRaw.trim()
  if (trimmed.length === 0) return { correct: false, earned: 0, points }
  if (trimmed.length >= 30) return { correct: true, earned: points, points }
  if (trimmed.length >= 10) {
    const earned = Math.round(points * 0.7 * 100) / 100
    return { correct: earned >= Math.round(points * 0.7 * 100) / 100, earned, points }
  }
  const earned = Math.round(points * 0.4 * 100) / 100
  return { correct: earned >= Math.round(points * 0.7 * 100) / 100, earned, points }
}
