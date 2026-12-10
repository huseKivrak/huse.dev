import assert from 'node:assert/strict'
import { test } from 'node:test'
import { analyze, wordAt } from './analyze.ts'
import { translit } from './translit.ts'

const split = (word: string) => analyze(word)?.pieces.map((p) => p.text).join('·')

test('splits words into morphemes, finding linking vowels', () => {
  assert.equal(split('chronology'), 'chron·o·logy')
  assert.equal(split('biology'), 'bio·logy')
  assert.equal(split('carnivore'), 'carn·i·vore')
  assert.equal(split('anarchy'), 'an·arch·y')
  assert.equal(split('photograph'), 'phot·o·graph')
})

test('reads a head-final compound literally', () => {
  assert.equal(analyze('chronophage')?.literal, 'eater of time')
  assert.equal(analyze('hydrophobia')?.literal, 'fear of water')
  assert.equal(analyze('biology')?.literal, 'study of life')
})

test('flags Greek–Latin hybrids', () => {
  assert.equal(analyze('chronovore')?.hybrid, true)
  assert.equal(analyze('chronophage')?.hybrid, false)
  assert.equal(analyze('somnambulist')?.hybrid, false, 'suffixes do not count')
})

test('offers completions for a morpheme still being typed', () => {
  const a = analyze('chronoph')!
  assert.equal(split('chronoph'), 'chron·o')
  assert.equal(a.pending, 'ph')
  const labels = a.options.map((o) => o.label)
  assert.ok(labels.includes('phage'), labels.join(' '))
  assert.ok(a.options.every((o) => o.morpheme.origin === 'grc'), 'Greek after Greek first')
})

test('offers endings for a finished root, with the linking vowel', () => {
  const inserts = analyze('chron')!.options.map((o) => o.insert)
  assert.ok(inserts.includes('ology'), inserts.join(' '))
  const latin = analyze('carn')!.options.map((o) => o.insert)
  assert.ok(latin.includes('ivore'), latin.join(' '))
})

test('offers no endings once the word has one', () => {
  assert.deepEqual(analyze('invisible')!.options, [])
  assert.deepEqual(analyze('chronophage')!.options, [])
})

test('notices words spelled the same from different sources', () => {
  const ped = analyze('ped')!.pieces[0]
  assert.equal(ped.alts.length, 1)
  assert.notEqual(ped.morpheme?.origin, ped.alts[0].origin)
})

test('stays quiet for short and common words', () => {
  assert.equal(analyze('a'), null)
  assert.equal(analyze('the'), null)
  assert.equal(analyze('house'), null)
})

test('finds the word around the caret', () => {
  assert.deepEqual(wordAt('a chronophage ate', 5), { start: 2, end: 13, word: 'chronophage' })
  assert.equal(wordAt('a  b', 2), null)
})

test('transliterates Greek the way English spells it', () => {
  assert.equal(translit('χρόνος'), 'chronos')
  assert.equal(translit('ψυχή'), 'psychē')
  assert.equal(translit('ὑπέρ'), 'hyper')
  assert.equal(translit('αἷμα'), 'haema')
  assert.equal(translit('ἀ-, ἀν-'), 'a-, an-')
  assert.equal(translit('ζῷον'), 'zōon')
  assert.equal(translit('-λογία'), '-logia')
})
