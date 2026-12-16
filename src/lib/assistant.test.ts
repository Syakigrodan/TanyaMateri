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
