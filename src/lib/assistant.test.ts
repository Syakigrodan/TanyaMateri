import test from 'node:test'
import assert from 'node:assert/strict'
import { answerAssistant } from './assistant.ts'

test('cara unggah materi', () => {
  const r = answerAssistant('bagaimana cara mengunggah materi?')
  assert.match(r.answer, /unggah/i)
  assert.equal(r.cta?.href, '/app/upload')
})

test('sapaan dibalas ramah tanpa memaksa buka pustaka', () => {
  const r = answerAssistant('hai')
  assert.match(r.answer, /halo/i)
  assert.equal(r.cta, undefined)
})

test('pertanyaan pelajaran diarahkan ke tutor materi', () => {
  const r = answerAssistant('jelaskan teori relativitas')
  assert.match(r.answer, /tutor/i)
  assert.equal(r.cta?.href, '/app/library')
})

test('hitungan sederhana bisa dijawab', () => {
  const r = answerAssistant('berapa 10 * 5')
  assert.match(r.answer, /50/)
})


test('bisa jawab pertanyaan jumlah soal kuis > 50', () => {
  const r = answerAssistant('apakah saya bisa minta soal kuis lebih dari 50 ?')
  assert.match(r.answer, /tidak ada batas keras|lebih dari 50|50/i)
  assert.match(r.answer, /pengaturan|tambah soal/i)
})

test('bisa jawab reset hasil belajar', () => {
  const r = answerAssistant('cara reset ringkasan kuis flashcard gimana?')
  assert.match(r.answer, /reset set belajar|per fitur|bersihkan/i)
})


test('bisa jawab pengulangan kuis saat nilai belum maksimal', () => {
  const r = answerAssistant('apakah saya bisa pengulangan kuis yang belum nilai nya maksimal')
  assert.match(r.answer, /buat kuis baru|ulang|kerjakan/i)
  assert.doesNotMatch(r.answer, /tidak ada batas keras jumlah soal kuis/i)
})

test('pertanyaan di luar aplikasi diberi info batasan asisten', () => {
  const r = answerAssistant('siapa presiden indonesia sekarang?')
  assert.match(r.answer, /fokus|khusus|seputar aplikasi|TanyaMateri|di luar/i)
})

test('pertanyaan fitur aplikasi umum dijawab', () => {
  const r = answerAssistant('apakah bisa upload beberapa file sekaligus?')
  assert.match(r.answer, /paket|beberapa file|multi/i)
})
