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

test('gradeAnswer mc rejects empty/junk answers (no coercion to 0)', () => {
  const q = normalizeQuestion({ question: 'Q', options: ['A','B','C'], answer_index: 0, explanation: 'e', topic: 't' }, 'mc')!
  for (const junk of [null, undefined, '', '  ', false, [], true]) {
    const r = gradeAnswer(q, junk)
    assert.equal(r.correct, false, `junk ${String(junk)} should not be correct`)
    assert.equal(r.earned, 0)
  }
  // valid numeric/string answers still work
  assert.equal(gradeAnswer(q, 0).correct, true)
  assert.equal(gradeAnswer(q, '0').correct, true)
  assert.equal(gradeAnswer(q, 1).correct, false)
})

test('gradeAnswer true_false accepts boolean/"true"/"false" only; rejects numeric/empty', () => {
  const qTrue = normalizeQuestion({ type:'true_false', question:'X', answer:true, explanation:'e', topic:'t' }, 'campuran')!
  const qFalse = normalizeQuestion({ type:'true_false', question:'Y', answer:false, explanation:'e', topic:'t' }, 'campuran')!
  // accepted forms
  assert.equal(gradeAnswer(qTrue, true).correct, true)
  assert.equal(gradeAnswer(qTrue, 'true').correct, true)
  assert.equal(gradeAnswer(qTrue, ' TRUE ').correct, true)
  assert.equal(gradeAnswer(qFalse, false).correct, true)
  assert.equal(gradeAnswer(qFalse, 'false').correct, true)
  // rejected numeric index/truthiness (avoids 0/1 ambiguity)
  assert.equal(gradeAnswer(qTrue, 1).correct, false)
  assert.equal(gradeAnswer(qTrue, 0).correct, false)
  assert.equal(gradeAnswer(qFalse, 0).correct, false)
  assert.equal(gradeAnswer(qFalse, 1).correct, false)
  // empty/null/undefined must not grade as false-correct
  assert.equal(gradeAnswer(qFalse, null).correct, false)
  assert.equal(gradeAnswer(qFalse, undefined).correct, false)
  assert.equal(gradeAnswer(qFalse, '').correct, false)
})

test('gradeAnswer essay 0.7 tier counts as correct for legacy compat', () => {
  const q = normalizeQuestion({ type:'essay', question:'Jelaskan', sample_answer:'Jawaban panjang contoh', explanation:'e', topic:'t', points:20 }, 'essay')!
  const mid = gradeAnswer(q, 'jawaban singkat cukup') // 22 chars => 0.7 tier
  assert.equal(mid.earned, 14)
  assert.equal(mid.correct, true)
  const short = gradeAnswer(q, 'pendek') // 6 chars => 0.4 tier
  assert.equal(short.earned, 8)
  assert.equal(short.correct, false)
})

test('normalizeQuestion accepts short_answer with keywords array', () => {
  const q = normalizeQuestion({ type:'short_answer', question:'Apa kepanjangan SQL?', sample_answer:'Structured Query Language', keywords:['structured','query','language'], explanation:'', topic:'db' }, 'campuran')
  assert.equal(q?.type, 'short_answer')
  assert.ok((q?.keywords?.length || 0) >= 1)
})

test('gradeAnswer short_answer 0.7 tier counts as correct (ruling)', () => {
  const q = normalizeQuestion({ type:'short_answer', question:'Apa itu SQL?', sample_answer:'Structured Query Language', keywords:['structured','query','language'], explanation:'e', topic:'db', points:10 }, 'campuran')!
  const mid = gradeAnswer(q, 'structured') // 1/3 keyword hits => 0.7 tier
  assert.equal(mid.earned, 7)
  assert.equal(mid.correct, true)
  const poor = gradeAnswer(q, 'unrelated answer here')
  assert.equal(poor.earned, 0)
  assert.equal(poor.correct, false)
})
