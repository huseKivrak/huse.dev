import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { read } from './analyze.ts'
import { contraries, counterparts } from './associate.ts'
import { band, index } from './attested.ts'
import { FUNCTION_WORDS, functionReading } from './function-words.ts'
import { LETTERS, letter } from './letters.ts'
import { LEXICON } from './lexicon.ts'
import { suggest } from './suggest.ts'

const attested = index(JSON.parse(readFileSync(new URL('../../../public/coin/attested.json', import.meta.url), 'utf8')))
const find = (form: string, origin: string) => LEXICON.find((m) => m.forms.includes(form) && m.origin === origin)!
const sections = (word: string) => suggest(word, read(word), attested)
const results = (word: string, kind: string) => sections(word).find((s) => s.kind === kind)?.items.map((i) => i.result) ?? []

test('knows real words and how common they are', () => {
  assert.equal(attested.tier('cat'), 10)
  assert.equal(attested.tier('chronophage'), null)
  assert.equal(band(10), 'core')
  assert.equal(band(60), 'rare')
  assert.deepEqual(attested.anagrams('stop', 8).sort(), ['opts', 'post', 'pots', 'spot', 'tops'])
  assert.ok(attested.neighbours('cat', 20).includes('act')) // transposed
  assert.ok(attested.neighbours('cat', 20).includes('cut')) // substituted
  assert.ok(attested.startingWith('chron', 10).every((w) => w.startsWith('chron')))
  assert.ok(attested.endingWith('vorous', 10).includes('herbivorous'))
})

test('leaves out inflections of words already listed', () => {
  assert.equal(attested.lemma('categories'), 'category')
  assert.equal(attested.lemma('catches'), 'catch')
  assert.equal(attested.lemma('stopped'), 'stop')
  assert.equal(attested.lemma('caring'), 'care')
  assert.equal(attested.lemma('chronic'), null)
  const cat = attested.startingWith('cat', 40)
  assert.ok(cat.includes('catch') && !cat.includes('catches') && !cat.includes('cats'))
})

test('finds real words built on the same morpheme', () => {
  const kin = attested.kin(find('chron', 'grc'), 30)
  assert.ok(kin.includes('chronology'))
  assert.ok(kin.includes('synchronous'))
})

test('completes the morpheme being typed, and reads the result', () => {
  const phage = sections('chronoph')[0].items[0]
  assert.equal(phage.result, 'chronophage')
  assert.equal(phage.parse, 'chron·o·phage')
  assert.equal(phage.reading, 'eater of time')
  assert.equal(phage.tier, null) // a coinage
})

test('derives other words from the ending', () => {
  assert.deepEqual(results('chronophage', 'derive').slice(0, 2), ['chronophagy', 'chronophagous'])
  const ous = sections('chronophage').find((s) => s.kind === 'derive')!.items[1]
  assert.equal(ous.reading, 'time-eating')
  assert.equal(ous.pos, 'adj.')
  assert.ok(results('biology', 'derive').includes('biologist'))
  assert.ok(results('carnivore', 'derive').includes('carnivorous'))
})

test('puts real prefixed words first, assimilated', () => {
  assert.equal(results('possible', 'prefix')[0], 'impossible')
  assert.ok(results('biology', 'prefix').includes('microbiology'))
  assert.deepEqual(results('hyper', 'prefix'), []) // no prefixes on a prefix
  assert.ok(results('hyper', 'next').includes('hyperphobia'))
})

test('pairs morphemes with counterparts and contraries', () => {
  assert.ok(counterparts(find('chron', 'grc')).includes(find('temp', 'la')))
  assert.ok(contraries(find('hyper', 'grc')).includes(find('hypo', 'grc')))
  assert.ok(contraries(find('bio', 'grc')).some((m) => m.forms.includes('necr')))
})

test('has a history for every letter and the common short words', () => {
  assert.equal(Object.keys(LETTERS).length, 26)
  assert.equal(letter('A')!.phoenician!.glyph, '\u{10900}')
  assert.equal(letter('x')!.phoenician, null)
  for (const w of ['the', 'and', 'of', 'to', 'is']) assert.ok(FUNCTION_WORDS.has(w), w)
  const the = functionReading('the')!
  assert.equal(the.pieces.length, 1)
  assert.equal(the.pieces[0].morpheme!.origin, 'ang')
  assert.equal(functionReading('chronophage'), null)
})
