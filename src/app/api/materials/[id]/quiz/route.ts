import { NextRequest, NextResponse } from 'next/server'
import { getOwnedMaterial, clampMaterialText } from '@/lib/material'
import { generate, extractJson, friendlyAiError } from '@/lib/ai/provider'
import { normalizeQuestion, type QuizQuestion } from '@/lib/quiz'
import { ensureImageAssetsForMaterial, downloadAsBase64, signedUrlFor } from '@/lib/materialImages'

export const runtime = 'nodejs'

const ALLOWED_TYPES = ['campuran', 'mc', 'essay', 'true_false', 'short_answer'] as const
type TypePref = (typeof ALLOWED_TYPES)[number]

function resolveTypePref(raw: unknown): TypePref {
  const v = String(raw || 'campuran')
  return (ALLOWED_TYPES as readonly string[]).includes(v) ? (v as TypePref) : 'campuran'
}

function buildTypeGuide(typePref: TypePref, count: number, selectedTypes?: string[]): string {
  const sel = Array.isArray(selectedTypes) && selectedTypes.length ? selectedTypes.filter((t) => (ALLOWED_TYPES as readonly string[]).includes(t) && t !== 'campuran') as string[] : []
  if (sel.length === 1) {
    const one = sel[0] as TypePref
    if (one === 'mc') return 'Buat SEMUA soal pilihan ganda (type "mc").'
    if (one === 'essay') return 'Buat SEMUA soal esai (type "essay").'
    if (one === 'true_false') return 'Buat SEMUA soal benar/salah (type "true_false") dengan field "answer" boolean (true/false).'
    if (one === 'short_answer') return 'Buat SEMUA soal isian singkat (type "short_answer") dengan "sample_answer" dan "keywords" (array kata kunci yang dinilai).'
  }
  if (sel.length > 1) {
    const labels: Record<string,string> = { mc:'pilihan ganda (mc)', essay:'esai (essay)', true_false:'benar/salah (true_false)', short_answer:'isian singkat (short_answer)' }
    const list = sel.map(t=>labels[t]||t).join(', ')
    return `Buat campuran HANYA dari tipe yang dipilih pengguna: ${list}. Sebarkan jumlah soal secara seimbang di antara tipe-tipe itu (total ${count} soal). Jangan membuat tipe di luar pilihan.`
  }
  switch (typePref) {
    case 'mc':
      return 'Buat SEMUA soal pilihan ganda (type "mc").'
    case 'essay':
      return 'Buat SEMUA soal esai (type "essay").'
    case 'true_false':
      return 'Buat SEMUA soal benar/salah (type "true_false") dengan field "answer" boolean (true/false).'
    case 'short_answer':
      return 'Buat SEMUA soal isian singkat (type "short_answer") dengan "sample_answer" dan "keywords" (array kata kunci yang dinilai).'
    case 'campuran':
    default:
      return `Buat campuran semua tipe: pilihan ganda (mc), esai (essay), benar/salah (true_false), dan isian singkat (short_answer). Sebarkan merata (total ${count} soal).`
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getOwnedMaterial(params.id)
    if ('error' in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status })
    const { supabase, user, material } = ctx
    const body = await req.json().catch(() => ({}))

    const countRaw = Number(body?.count || 5)
    // No hard cap from user side; we keep a high safety ceiling. Client batches for large requests.
    const count = Math.min(200, Math.max(1, Number.isFinite(countRaw) ? Math.round(countRaw) : 5))
    const typePref = resolveTypePref(body?.type)
    const selectedTypes = Array.isArray(body?.types) ? body.types.map((t:any)=>String(t)) : undefined
    const instruction = String(body?.instruction || '').trim().slice(0, 800)

    const text = clampMaterialText(material.extracted_text, 16000)
    if (text.length < 30) return NextResponse.json({ error: 'Teks materi terlalu pendek untuk dibuat kuis.' }, { status: 400 })

    const typeGuide = buildTypeGuide(typePref, count, selectedTypes)
    const wantsImage = /\b(gambar|grafik|diagram|foto|visual|ilustrasi|chart|figure)\b/i.test(instruction)

    // Load image assets from material (uploaded image files). Embedded images inside PDF/PPTX/DOCX are not extracted yet.
    const imageAssets = await ensureImageAssetsForMaterial({
      supabase,
      userId: user.id,
      materialId: material.id,
      storagePath: (material as any).storage_path,
      fileType: (material as any).file_type,
      fileName: (material as any).file_name,
    })

    let warning: string | null = null
    const imageInputs: { mime: string; data: string; path: string; name: string }[] = []
    if (wantsImage) {
      if (imageAssets.length === 0) {
        // No extractable image assets. We'll allow AI to generate a simple SVG visual (see imageGuide).
        // If it still can't, we'll warn after generation.
      } else {
        for (const asset of imageAssets.slice(0, 4)) {
          const dl = await downloadAsBase64(supabase, asset.path)
          if (dl) imageInputs.push({ ...dl, path: asset.path, name: asset.name })
        }
        if (imageInputs.length === 0) {
          warning = 'Gambar materi ditemukan tapi tidak bisa dimuat saat ini. AI akan mencoba membuat visual sederhana jika relevan.'
        }
      }
    }

    const imageGuide = imageInputs.length > 0
      ? `\n- Pengguna meminta soal bergambar. Gunakan HANYA gambar yang dilampirkan (gambar materi) bila relevan.
- Jika menyertakan soal bergambar, tambahkan field "image_storage_path" (pilih salah satu dari daftar path di bawah) dan "image_caption" (keterangan singkat gambar).
- Jangan mengarang gambar. Jika tidak ada gambar yang relevan untuk suatu soal, jangan pakai field gambar.
- JANGAN menulis rujukan seperti "Gambar 1 pada modul" kecuali kamu benar-benar melampirkan image_storage_path untuk soal itu.
- Daftar gambar materi (path => nama): ${imageInputs.map((im, i) => `[${i+1}] ${im.path} => ${im.name}`).join('; ')}`
      : (wantsImage
        ? `\n- Pengguna meminta soal bergambar, tetapi tidak ada file gambar materi yang tersedia.
- BOLEH buat soal bergambar dengan cara membuat visual sederhana buatan AI yang RELEVAN dengan materi (mis. diagram alur, tabel sederhana, grafik batang/garis sederhana, skema). 
- Jika membuat visual buatan AI, sertakan field "image_svg" berisi SVG valid (self-contained, tanpa script, tanpa external image/link), dan "image_caption". SVG harus sederhana, mudah dibaca, ukuran viewBox wajar (mis. 400x240).
- Jika tidak memungkinkan membuat visual yang relevan/akurat dari materi, jangan paksa gambar; buat soal teks biasa.
- JANGAN menulis rujukan seperti "Gambar 1 pada modul" jika tidak ada gambar yang dilampirkan.`
        : `\n- Jangan menyertakan field gambar. Jangan merujuk "Gambar 1/Gambar pada modul" kecuali gambar benar-benar disediakan.`)

    const instructionLine = instruction ? `\n- Instruksi tambahan dari pengguna (ikuti selama tidak bertentangan dengan materi): ${instruction}` : ''

    let out = ''
    let provider: 'gemini' | 'groq' = 'gemini'
    try {
      const r = await generate({
        system: 'Kamu adalah asisten belajar. Buat soal hanya dari materi yang diberikan. Keluarkan JSON valid saja.',
        messages: [{
          role: 'user',
          content: `Buat kuis dari materi berikut.

Kembalikan JSON dengan format:
{"questions":[
  {"type":"mc","question":"...","options":["A","B","C","D"],"answer_index":0,"explanation":"penjelasan singkat","topic":"topik","points":10},
  {"type":"essay","question":"...","sample_answer":"jawaban contoh singkat yang benar berdasarkan materi","explanation":"panduan penilaian singkat","topic":"topik","points":20},
  {"type":"true_false","question":"...","answer":true,"explanation":"penjelasan singkat","topic":"topik","points":10},
  {"type":"short_answer","question":"...","sample_answer":"jawaban singkat yang benar","keywords":["kata","kunci"],"explanation":"penjelasan singkat","topic":"topik","points":10}
]}
(Opsional, hanya jika diminta/relevan): tambahkan "image_storage_path" + "image_caption" ATAU "image_svg" + "image_caption" pada soal yang memakai gambar.)

Aturan:
- Buat tepat ${count} soal.
- ${typeGuide}
- Soal pilihan ganda (mc): 4 opsi, answer_index 0-based.
- Soal esai (essay): minta jawaban singkat/pemahaman, sertakan sample_answer dan explanation sebagai rubrik.
- Soal benar/salah (true_false): sertakan field "answer" boolean (true atau false).
- Soal isian singkat (short_answer): sertakan "sample_answer" dan "keywords" (array kata kunci penting).
- Pertanyaan, opsi, dan penjelasan dalam Bahasa Indonesia.
- Soal harus menguji pemahaman dan hanya berdasarkan materi.
- Setiap soal wajib punya "topic" (topik spesifik) dan "points" (angka).
- points: MC/true_false/short_answer = 10, Essay = 20.
- Jangan mengarang di luar materi.${instructionLine}${imageGuide}

MATERI:
${text}`
        }],
        json: true,
        temperature: 0.4,
        ...(imageInputs.length > 0 ? { images: imageInputs.map(({ mime, data }) => ({ mime, data })) } : {}),
      })
      out = r.text
      provider = r.provider
    } catch (e: any) {
      // If multimodal request fails, fall back to text-only generation but warn.
      if (imageInputs.length > 0) {
        console.error('Quiz image generation failed, falling back to text-only:', e?.message)
        warning = (warning ? warning + ' ' : '') + 'Soal bergambar diminta, tapi pemrosesan gambar gagal; kuis dibuat tanpa gambar.'
        const r = await generate({
          system: 'Kamu adalah asisten belajar. Buat soal hanya dari materi yang diberikan. Keluarkan JSON valid saja.',
          messages: [{ role: 'user', content: `Buat kuis dari materi berikut.\n\nKembalikan JSON dengan format {"questions":[...]} seperti biasa.\nAturan: Buat tepat ${count} soal. ${typeGuide} Bahasa Indonesia. Tanpa field gambar.${instructionLine}\n\nMATERI:\n${text}` }],
          json: true,
          temperature: 0.4,
        })
        out = r.text
        provider = r.provider
      } else {
        throw e
      }
    }

    let parsed: any = {}
    try { parsed = extractJson<any>(out) } catch { parsed = {} }
    const questions = Array.isArray(parsed?.questions) ? parsed.questions : Array.isArray(parsed) ? parsed : []
    const allowedPaths = new Set(imageInputs.map((im) => im.path))
    const allowedSet = new Set((selectedTypes && selectedTypes.length ? selectedTypes : (typePref !== 'campuran' ? [typePref] : [])).filter((t:string)=>t!=='campuran'))
    const cleaned: QuizQuestion[] = questions
      .slice(0, 220)
      .map((q: any) => {
        // only allow image_storage_path that we actually provided
        if (q && typeof q.image_storage_path === 'string' && !allowedPaths.has(q.image_storage_path)) {
          delete q.image_storage_path
        }
        return normalizeQuestion(q, typePref)
      })
      .filter((q: QuizQuestion | null): q is QuizQuestion => q !== null && (allowedSet.size === 0 || allowedSet.has(q.type)))

    if (cleaned.length < 1) return NextResponse.json({ error: 'AI gagal membuat kuis yang valid. Coba lagi.' }, { status: 500 })

    // Resolve signed URLs for response (so client can render immediately)
    const withUrls = await Promise.all(cleaned.map(async (q) => {
      if (!q.image_storage_path) return q
      const url = await signedUrlFor(supabase, q.image_storage_path)
      return url ? { ...q, image_url: url } : q
    }))

    // Guard: jangan biarkan soal merujuk "Gambar 1 pada modul" bila tidak ada gambar yang benar-benar dilampirkan.
    const sanitized = withUrls.map((q: any) => {
      const hasImg = !!(q.image_storage_path || q.image_url || q.image_svg)
      if (hasImg) return q
      const refRe = /\b(berdasarkan\s+)?(visualisasi\s+)?(gambar|grafik|diagram|tabel|bagan|skema)\s*(\d+|[ivx]+)?\s*(pada|di|dalam)\s*(modul|materi|slide|dokumen|lampiran)\b/gi
      const refRe2 = /\bberdasarkan\s+(gambar|grafik|diagram|visualisasi|tabel|bagan|skema)\b[^.?!\n]{0,80}/gi
      const question = String(q.question || '')
      if (!refRe.test(question) && !refRe2.test(question)) return q
      // Hapus rujukan gambar yang tidak ada agar soal tetap bisa dijawab dari teks/konteks materi.
      const cleanedQ = question
        .replace(refRe, 'berdasarkan materi')
        .replace(refRe2, 'berdasarkan materi')
        .replace(/\s{2,}/g, ' ')
        .trim()
      return { ...q, question: cleanedQ }
    })

    const hasAnyImage = sanitized.some((q: any) => q.image_storage_path || q.image_url || q.image_svg)
    const missingRefCount = withUrls.filter((q: any) => {
      const hasImg = !!(q.image_storage_path || q.image_url || q.image_svg)
      if (hasImg) return false
      const text = String(q.question || '')
      return /\b(gambar|grafik|diagram|tabel|visualisasi)\s*(\d+|[ivx]+)?\s*(pada|di|dalam)\s*(modul|materi|slide|dokumen)\b/i.test(text)
        || /\bberdasarkan\s+(gambar|grafik|diagram|visualisasi)\b/i.test(text)
    }).length

    if (missingRefCount > 0) {
      warning = (warning ? warning + ' ' : '') + 'Ada soal yang merujuk gambar/modul tetapi gambarnya tidak tersedia; rujukan itu disesuaikan agar soal tetap bisa dikerjakan. Untuk soal bergambar yang akurat, unggah screenshot/grafik sebagai PNG/JPG/WebP.'
    }
    if (wantsImage && imageInputs.length > 0 && !hasAnyImage) {
      warning = (warning ? warning + ' ' : '') + 'AI tidak menemukan gambar materi yang relevan untuk dijadikan soal bergambar. Soal dibuat tanpa gambar.'
    }
    if (wantsImage && !hasAnyImage) {
      warning = (warning ? warning + ' ' : '') + 'Kamu meminta soal bergambar, tapi tidak ada gambar materi yang bisa dipakai dan AI tidak membuat visual yang relevan. Soal tetap dibuat tanpa gambar. Tip: untuk gambar dari PDF/PPTX, unggah screenshot/grafik sebagai PNG/JPG/WebP di paket materi; gambar tertanam PPTX/DOCX dicoba diambil otomatis.'
    }

    const { data, error } = await supabase.from('quizzes').insert({
      material_id: material.id,
      user_id: user.id,
      questions: cleaned,
    }).select('id').single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ quizId: data.id, questions: withUrls, provider, ...(warning ? { warning } : {}) })
  } catch (e: any) {
    return NextResponse.json({ error: friendlyAiError(e) }, { status: 500 })
  }
}


export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getOwnedMaterial(params.id)
    if ('error' in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status })
    const { supabase, user, material } = ctx
    const { error } = await supabase.from('quizzes').delete().eq('material_id', material.id).eq('user_id', user.id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Gagal menghapus kuis.' }, { status: 500 })
  }
}
