import assert from 'node:assert/strict'
import { test } from 'node:test'
import { align } from './align.ts'
import { analyze } from './analyze.ts'
import { LEXICON } from './lexicon.ts'
import { charName, codePoint, notes, partOfSpeech, roman } from './present.ts'

const find = (form: string, origin: string) =>
  LEXICON.find((m) => m.forms.includes(form) && m.origin === origin)!

const show = (form: string, origin: string) =>
  align(form, find(form, origin))
    .map((s) => `${s.text}${s.src ? '←' + s.src : ''}`)
    .join(' ')

test('aligns English letters with the Greek they came from', () => {
  assert.equal(show('chron', 'grc'), 'ch←χ r←ρ o←ό n←ν')
  assert.equal(show('hyper', 'grc'), 'h←῾ y←υ p←π e←έ r←ρ')
  assert.equal(show('logy', 'grc'), 'l←λ o←ο g←γ y←ί')
  assert.equal(show('phyte', 'grc'), 'ph←φ y←υ t←τ e')
})

test('takes whichever cited form explains the stem', () => {
  assert.equal(show('ped', 'grc'), 'p←π e←αι d←δ') // from παιδός, not παῖς
  assert.equal(show('carn', 'la'), 'c←c a←a r←r n←n') // from carnis, not carō
  assert.equal(show('vit', 'la'), 'v←v i←ī t←t')
})

test('names the part of speech from the ending', () => {
  assert.equal(partOfSpeech(analyze('chronology')!), 'n.')
  assert.equal(partOfSpeech(analyze('chronic')!), 'adj.')
  assert.equal(partOfSpeech(analyze('chron')!), 'comb. form')
  assert.equal(partOfSpeech(analyze('chronoph')!), null)
})

test('notes assimilation, homographs and hybrids', () => {
  assert.deepEqual(notes(analyze('import')!).slice(0, 1), [
    '‹in-› assimilated to ‹im-› before ‹p›',
  ])
  assert.ok(notes(analyze('anarchy')!).includes('‹an-› is ‹a-› before a vowel'))
  assert.ok(notes(analyze('ped')!).some((n) => n.includes('L. pēs, pedis ‘foot’')))
  assert.ok(notes(analyze('television')!).includes('a hybrid formation, Greek and Latin'))
})

test('writes numbers and characters the old way', () => {
  assert.equal(roman(2026), 'MMXXVI')
  assert.equal(roman(14), 'XIV')
  assert.equal(charName('h'), 'LATIN SMALL LETTER H')
  assert.equal(charName('ς'), 'GREEK SMALL LETTER FINAL SIGMA')
  assert.equal(charName('Ω'), 'GREEK CAPITAL LETTER OMEGA')
  assert.equal(charName(' '), 'SPACE')
  assert.equal(codePoint('χ'), 'U+03C7')
})
