// How an analysis is written up: as a dictionary entry would, with a part
// of speech, an etymology in brackets and notes, plus the small apparatus
// (roman numerals, Unicode names) the page dresses itself in.

import type { Analysis } from './analyze.ts'
import { ORIGINS, type Morpheme, type Origin } from './lexicon.ts'

export const abbr = (origin: Origin) => ORIGINS[origin].abbr

// The first sense of a gloss: "loving, dear" → "loving".
export const sense = (m: Morpheme) => m.gloss.split(/[,;]/)[0].trim()

// A morpheme as dictionaries cite it: hyper-, chron-, -logy.
export function cite(m: Morpheme): string {
  const form = m.forms[0]
  if (m.role === 'prefix') return form + '-'
  if (m.role === 'suffix') return '-' + form
  return form + '-'
}

// 1st, 2nd, 3rd, 24th.
export function ordinal(n: number): string {
  const teen = n % 100 >= 11 && n % 100 <= 13
  const end = teen ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'
  return n + end
}

// What a word ending in this suffix is, by the suffix's main form.
const POS: Record<string, string> = {
  logy: 'n.', graphy: 'n.', cracy: 'n.', crat: 'n.', mania: 'n.', itis: 'n.',
  osis: 'n.', oid: 'adj. & n.', ism: 'n.', ist: 'n.', ize: 'v.', ic: 'adj.',
  tic: 'adj.', ia: 'n.', y: 'n.', cide: 'n.', able: 'adj.', al: 'adj.',
  ance: 'n.', ant: 'adj. & n.', ary: 'adj. & n.', ate: 'v.', fy: 'v.',
  ile: 'adj.', ine: 'adj.', ion: 'n.', ity: 'n.', ive: 'adj.', ment: 'n.',
  or: 'n.', ous: 'adj.', tude: 'n.', ure: 'n.', dom: 'n.', er: 'n.',
  ful: 'adj.', hood: 'n.', ing: 'n.', less: 'adj.', ly: 'adv.', ness: 'n.',
  ship: 'n.', some: 'adj.', ward: 'adv. & adj.', esque: 'adj.', ette: 'n.',
}

export function partOfSpeech(a: Analysis): string | null {
  if (a.pending) return null
  const content = a.pieces.flatMap((p) => (p.morpheme ? [p.morpheme] : []))
  const last = content.at(-1)
  if (!last) return null
  if (last.role === 'suffix') return POS[last.forms[0]] ?? null
  if (last.role === 'prefix') return 'prefix'
  return content.length === 1 ? 'comb. form' : 'n.'
}

// Remarks a careful entry would make: spellings that changed to fit their
// neighbour, forms that could come from elsewhere, mixed parentage.
export function notes(a: Analysis): string[] {
  const out: string[] = []
  a.pieces.forEach((p, i) => {
    const m = p.morpheme
    if (!m) return
    if (m.role === 'prefix' && p.text !== m.forms[0]) {
      const next = a.pieces[i + 1]?.text ?? a.pending
      out.push(
        /^[aeiouy]/.test(next)
          ? `‹${p.text}-› is ‹${m.forms[0]}-› before a vowel`
          : `‹${m.forms[0]}-› assimilated to ‹${p.text}-›${next ? ` before ‹${next[0]}›` : ''}`,
      )
    }
    for (const alt of p.alts) {
      out.push(`‹${p.text}› may also be ${abbr(alt.origin)} ${alt.source} ‘${sense(alt)}’`)
    }
  })
  if (a.hybrid) out.push('a hybrid formation, Greek and Latin')
  return out
}

// chron·o·ph… : the reading so far, as one string.
export function parseLine(a: Analysis | null, word: string): string {
  if (!a) return word.toLowerCase()
  const parts = a.pieces.map((p) => p.text)
  if (a.pending) parts.push(a.pending + '…')
  return parts.join('·')
}

const NUMERALS: [number, string][] = [
  [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
  [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
]

export function roman(n: number): string {
  let out = ''
  for (const [value, letters] of NUMERALS) {
    while (n >= value) {
      out += letters
      n -= value
    }
  }
  return out
}

export const romanDate = (d: Date) =>
  [d.getDate(), d.getMonth() + 1, d.getFullYear()].map(roman).join(' · ')

const GREEK = `alpha beta gamma delta epsilon zeta eta theta iota kappa lamda mu nu xi
  omicron pi rho final_sigma sigma tau upsilon phi chi psi omega`.split(/\s+/)

const DIGITS = 'zero one two three four five six seven eight nine'.split(' ')

const NAMED: Record<string, string> = {
  ' ': 'space', '\n': 'line feed', '\t': 'character tabulation', '.': 'full stop',
  ',': 'comma', ';': 'semicolon', ':': 'colon', '?': 'question mark',
  '!': 'exclamation mark', "'": 'apostrophe', '’': 'right single quotation mark',
  '"': 'quotation mark', '-': 'hyphen-minus', '–': 'en dash', '—': 'em dash',
  '(': 'left parenthesis', ')': 'right parenthesis',
}

// The Unicode name of a character, for the common ones: "h" → LATIN SMALL LETTER H.
export function charName(ch: string): string {
  const cp = ch.codePointAt(0) ?? 0
  let name = ''
  if (/^[a-z]$/.test(ch)) name = `latin small letter ${ch}`
  else if (/^[A-Z]$/.test(ch)) name = `latin capital letter ${ch}`
  else if (/^[0-9]$/.test(ch)) name = `digit ${DIGITS[+ch]}`
  else if (cp >= 0x3b1 && cp <= 0x3c9) name = `greek small letter ${GREEK[cp - 0x3b1]}`
  else if (cp >= 0x391 && cp <= 0x3a9 && cp !== 0x3a2) name = `greek capital letter ${GREEK[cp - 0x391]}`
  else name = NAMED[ch] ?? ''
  return name.replace('_', ' ').toUpperCase()
}

export const codePoint = (ch: string) =>
  'U+' + (ch.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')
