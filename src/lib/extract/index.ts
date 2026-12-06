import mammoth from 'mammoth'
import JSZip from 'jszip'

export type ExtractResult = { text: string; kind: 'text' | 'image'; imageBase64?: string; mime?: string }

const TEXT_EXT = ['txt', 'md', 'csv']
const IMAGE_EXT = ['png', 'jpg', 'jpeg', 'webp']

export function extOf(name: string) {
  return (name.split('.').pop() || '').toLowerCase()
}

export function supportedExt(ext: string) {
  return ['pdf', 'pptx', 'ppt', 'docx', 'txt', 'md', 'csv', 'png', 'jpg', 'jpeg', 'webp'].includes(ext)
}

export async function extractFromBuffer(buf: Buffer, filename: string, mime?: string): Promise<ExtractResult> {
  const ext = extOf(filename)

  if (IMAGE_EXT.includes(ext)) {
    return { text: '', kind: 'image', imageBase64: buf.toString('base64'), mime: mime || (ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg') }
  }

  if (TEXT_EXT.includes(ext)) {
    return { text: buf.toString('utf-8').replace(/\s+/g, ' ').trim(), kind: 'text' }
  }

  if (ext === 'pdf') {
    // pdf-parse v2 (externalized from bundler via next.config)
    const mod: any = await import('pdf-parse')
    const PDFParse = mod.PDFParse || mod.default?.PDFParse || mod.default
    if (!PDFParse) throw new Error('Parser PDF tidak tersedia.')
    const parser = new PDFParse({ data: new Uint8Array(buf) })
    try {
      const data = await parser.getText()
      const text = (data?.text || '').replace(/\s+/g, ' ').trim()
      if (!text) throw new Error('PDF tidak berisi teks yang bisa dibaca. Coba file lain atau unggah sebagai gambar.')
      return { text, kind: 'text' }
    } finally {
      if (parser?.destroy) await parser.destroy().catch(() => {})
    }
  }

  if (ext === 'docx') {
    const res = await mammoth.extractRawText({ buffer: buf })
    const text = (res.value || '').replace(/\s+/g, ' ').trim()
    if (!text) throw new Error('DOCX kosong atau tidak bisa dibaca.')
    return { text, kind: 'text' }
  }

  if (ext === 'pptx' || ext === 'ppt') {
    if (ext === 'ppt') throw new Error('Format .ppt (lama) belum didukung langsung. Simpan sebagai .pptx lalu unggah lagi.')
    const zip = await JSZip.loadAsync(buf)
    const slideFiles = Object.keys(zip.files)
      .filter(n => n.startsWith('ppt/slides/slide') && n.endsWith('.xml'))
      .sort((a, b) => {
        const na = parseInt(a.match(/slide(\d+)/)?.[1] || '0', 10)
        const nb = parseInt(b.match(/slide(\d+)/)?.[1] || '0', 10)
        return na - nb
      })
    const out: string[] = []
    for (const f of slideFiles) {
      const xml = await zip.files[f].async('string')
      const texts = Array.from(xml.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g)).map(m => m[1])
      if (texts.length) out.push(texts.join(' '))
    }
    const text = out.join('\n').replace(/\s+/g, ' ').trim()
    if (!text) throw new Error('PPTX tidak berisi teks yang bisa dibaca.')
    return { text, kind: 'text' }
  }

  throw new Error(`Format .${ext || 'ini'} belum didukung.`)
}
