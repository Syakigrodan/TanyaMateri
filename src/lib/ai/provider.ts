export type ChatMessage = { role: 'user' | 'assistant' | 'system'; content: string }

export type GenerateImageInput = { mime: string; data: string }

type GenerateOptions = {
  system?: string
  messages: ChatMessage[]
  json?: boolean
  temperature?: number
  images?: GenerateImageInput[]
}

const GEMINI_MODELS = [
  process.env.GEMINI_MODEL,
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-flash-latest',
  'gemini-flash-lite-latest',
  'gemini-3.1-flash-lite',
].filter((v, i, a): v is string => !!v && a.indexOf(v) === i)

async function callGeminiModel(model: string, opts: GenerateOptions): Promise<string> {
  const key = process.env.GEMINI_API_KEY
  if (!key) throw new Error('GEMINI_API_KEY missing')
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`
  const contents = opts.messages
    .filter(m => m.role !== 'system')
    .map((m, idx, arr) => {
      const parts: any[] = [{ text: m.content }]
      // attach images to the last user message only
      const isLastUser = m.role === 'user' && idx === arr.length - 1
      if (isLastUser && opts.images?.length) {
        for (const img of opts.images) {
          parts.push({ inlineData: { mimeType: img.mime, data: img.data } })
        }
      }
      return { role: m.role === 'assistant' ? 'model' : 'user', parts }
    })
  const body: any = {
    contents,
    generationConfig: { temperature: opts.temperature ?? 0.5, ...(opts.json ? { responseMimeType: 'application/json' } : {}) },
  }
  if (opts.system) body.systemInstruction = { parts: [{ text: opts.system }] }
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(35000) })
  if (!res.ok) {
    const t = await res.text().catch(() => '')
    const err: any = new Error(`Gemini error ${res.status} (${model}): ${t.slice(0, 200)}`)
    err.status = res.status
    throw err
  }
  const data = await res.json()
  const text = data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('') || ''
  if (!text) throw new Error(`Gemini returned empty response (${model})`)
  return text
}

async function callGemini(opts: GenerateOptions): Promise<string> {
  let lastErr: any
  for (const model of GEMINI_MODELS) {
    try {
      return await callGeminiModel(model, opts)
    } catch (e: any) {
      lastErr = e
      const status = Number(e?.status || 0)
      // try next Gemini model on limit/not found/unavailable; otherwise also try next as fallback
      if (status === 429 || status === 404 || status === 403 || status === 503 || status === 500) continue
      continue
    }
  }
  throw lastErr || new Error('Semua model Gemini gagal.')
}

const GROQ_MODELS = [
  process.env.GROQ_MODEL,
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
  'qwen/qwen3.8-27b',
  'allam-2-7b',
].filter((v, i, a): v is string => !!v && a.indexOf(v) === i)

async function callGroqModel(model: string, opts: GenerateOptions): Promise<string> {
  const key = process.env.GROQ_API_KEY
  if (!key) throw new Error('GROQ_API_KEY missing')
  const messages: any[] = []
  if (opts.system) messages.push({ role: 'system', content: opts.system })
  for (const m of opts.messages) messages.push({ role: m.role, content: m.content })
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      messages,
      temperature: opts.temperature ?? 0.5,
      ...(opts.json ? { response_format: { type: 'json_object' } } : {}),
    }),
    signal: AbortSignal.timeout(35000),
  })
  if (!res.ok) {
    const t = await res.text().catch(() => '')
    const err: any = new Error(`Groq error ${res.status} (${model}): ${t.slice(0, 200)}`)
    err.status = res.status
    throw err
  }
  const data = await res.json()
  const text = data?.choices?.[0]?.message?.content || ''
  if (!text) throw new Error(`Groq returned empty response (${model})`)
  return text
}

async function callGroq(opts: GenerateOptions): Promise<string> {
  let lastErr: any
  for (const model of GROQ_MODELS) {
    try {
      return await callGroqModel(model, opts)
    } catch (e: any) {
      lastErr = e
      continue
    }
  }
  throw lastErr || new Error('Semua model Groq gagal.')
}

export async function generate(opts: GenerateOptions): Promise<{ text: string; provider: 'gemini' | 'groq' }> {
  // When images are provided, prefer Gemini (multimodal). Do not fall back to Groq text-only.
  if (opts.images?.length) {
    const text = await callGemini(opts)
    return { text, provider: 'gemini' }
  }
  try {
    const text = await callGemini(opts)
    return { text, provider: 'gemini' }
  } catch (e: any) {
    // Fallback to Groq on limit or any Gemini failure (PRD: pindah otomatis saat limit; also pragmatic)
    if (process.env.GROQ_API_KEY) {
      try {
        const text = await callGroq(opts)
        return { text, provider: 'groq' }
      } catch (e2: any) {
        // if gemini failed for non-limit reason and groq also fails, throw groq error
        throw e2
      }
    }
    throw e
  }
}

export function extractJson<T>(text: string): T {
  const m = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const raw = m ? m[1] : text
  const start = raw.indexOf('{')
  const startArr = raw.indexOf('[')
  const s = start === -1 ? startArr : startArr === -1 ? start : Math.min(start, startArr)
  if (s === -1) throw new Error('No JSON found in model response')
  // find matching end
  const open = raw[s]
  const close = open === '{' ? '}' : ']'
  let depth = 0; let inStr = false; let esc = false
  for (let i = s; i < raw.length; i++) {
    const ch = raw[i]
    if (esc) { esc = false; continue }
    if (ch === '\\') { esc = true; continue }
    if (ch === '"') { inStr = !inStr; continue }
    if (inStr) continue
    if (ch === open) depth++
    if (ch === close) { depth--; if (depth === 0) return JSON.parse(raw.slice(s, i + 1)) as T }
  }
  return JSON.parse(raw.slice(s)) as T
}

export async function ocrImage(base64: string, mime: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY
  if (!key) throw new Error('GEMINI_API_KEY missing untuk OCR gambar')
  let lastErr: any
  for (const model of GEMINI_MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`
      const body = {
        contents: [{ role: 'user', parts: [
          { text: 'Ekstrak semua teks yang terbaca dari gambar materi kuliah ini. Tulis teksnya apa adanya secara rapi. Jika ada rumus atau poin, pertahankan. Jangan tambahkan komentar.' },
          { inlineData: { mimeType: mime, data: base64 } },
        ]}],
        generationConfig: { temperature: 0.1 },
      }
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(45000) })
      if (!res.ok) {
        const t = await res.text().catch(() => '')
        const err: any = new Error(`OCR Gemini error ${res.status} (${model}): ${t.slice(0, 200)}`)
        err.status = res.status
        throw err
      }
      const data = await res.json()
      const text = data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('') || ''
      if (!text) throw new Error(`OCR tidak menemukan teks pada gambar (${model}).`)
      return text.trim()
    } catch (e: any) {
      lastErr = e
      continue
    }
  }
  throw lastErr || new Error('OCR Gemini gagal di semua model.')
}

export function friendlyAiError(e: any): string {
  const msg = String(e?.message || e || 'Terjadi kesalahan AI.')
  const status = Number(e?.status || 0)
  if (e?.name === 'TimeoutError' || /timeout|timed out|aborted/i.test(msg)) {
    return 'Permintaan AI terlalu lama (timeout). Coba lagi, atau gunakan materi yang lebih pendek.'
  }
  if (status === 429 || /rate limit|quota|too many requests/i.test(msg)) {
    return 'Batas pemakaian AI sedang tercapai. Sistem sudah mencoba model lain; tunggu sebentar lalu coba lagi.'
  }
  if (status === 401 || status === 403 || /api key|missing|unauthorized|forbidden/i.test(msg)) {
    return 'Kunci API AI tidak valid atau belum dikonfigurasi. Cek GEMINI_API_KEY / GROQ_API_KEY di server.'
  }
  if (/not valid json|empty response/i.test(msg)) {
    return 'AI mengembalikan jawaban yang tidak valid. Coba generate lagi.'
  }
  if (/GEMINI_API_KEY missing/i.test(msg) && /GROQ_API_KEY missing/i.test(msg)) {
    return 'Belum ada API key AI yang dikonfigurasi.'
  }
  if (/missing/i.test(msg) && /GROQ_API_KEY|GEMINI_API_KEY/.test(msg)) {
    return 'Konfigurasi AI belum lengkap di server. ' + msg
  }
  return msg.length > 220 ? msg.slice(0, 220) + '...' : msg
}