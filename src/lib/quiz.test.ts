import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeQuestion, gradeAnswer } from './quiz.ts'

test('normalizeQuestion keeps mc and defaults', () => {
  const q = normalizeQuestion({ question: 'Apa itu DB?', options: ['A','B','C','D'], answer_index: 1, explanation: 'x', topic: 'DB' }, 'mc')
  assert.equal(q?.type, 'mc')
  assert.equal(q?.answer_index, 1)
  assert.equal(q?.points, 10)
})

test('normalizeQuestion maps true_false', () => {
  const q = normalizeQuestion({ type: 'true_false', question: 'Bumi bulat', answer: true, explanation: 'ya' }, 'campuran')
  assert.equal(q?.type, 'true_false')
  assert.equal(q?.answer, true)
})

test('gradeAnswer true_false exact', () => {
  const q = normalizeQuestion({ type:'true_false', question:'X', answer:true, explanation:'e', topic:'t' }, 'campuran')!
  assert.deepEqual(gradeAnswer(q, true), { correct: true, earned: q.points, points: q.points })
  assert.equal(gradeAnswer(q, false).correct, false)
  assert.equal(gradeAnswer(q, false).earned, 0)
})

test('gradeAnswer short_answer keyword match is case/punct insensitive', () => {
  const q = normalizeQuestion({ type:'short_answer', question:'Sebutkan ibukota Indonesia', sample_answer:'Jakarta', keywords:['Jakarta'], explanation:'e', topic:'geo', points:10 }, 'campuran')!
  assert.equal(gradeAnswer(q, ' jakarta. ').correct, true)
  assert.equal(gradeAnswer(q, 'bandung').correct, false)
  assert.equal(gradeAnswer(q, '').earned, 0)
})

test('gradeAnswer essay gives partial credit by length (compat)', () => {
  const q = normalizeQuestion({ type:'essay', question:'Jelaskan', sample_answer:'Jawaban panjang contoh', explanation:'e', topic:'t', points:20 }, 'essay')!
  assert.equal(gradeAnswer(q, 'singkat').earned > 0, true)
  assert.equal(gradeAnswer(q, '').earned, 0)
})
