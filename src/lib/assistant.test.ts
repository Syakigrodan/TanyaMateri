import test from 'node:test'
import assert from 'node:assert/strict'
import { answerAssistant } from './assistant.ts'

test('cara unggah materi', () => {
  const r = answerAssistant('bagaimana cara mengunggah materi?')
  assert.match(r.answer, /unggah/i)
  assert.equal(r.cta?.href, '/app/upload')
})

test('topik di luar pengetahuan assistant', () => {
  const r = answerAssistant('jelaskan teori relativitas meine')
  assert.match(r.answer, /materi/i)
})
