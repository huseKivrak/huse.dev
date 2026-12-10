// Growing a word at either end.
//
// Derivations change its ending by the spelling rules of its family:
// chronophage → chronophagy, chronophagous, chronophagic; biology →
// biologist, biological. Prefixations put something in front, assimilating
// the prefix to the first letter as Latin and Greek did: in + possible →
// impossible, syn + pathy → sympathy, ad + fix → affix.

import type { Piece } from './analyze.ts'
import type { Morpheme } from './lexicon.ts'

// gloss: {} is the sense of the parts before the ending (chron → time),
// {w} the word itself, {ing} and {s} its verb forms.
type Rule = [to: string, pos: string, gloss: string]

const FAMILIES: [string, Rule[]][] = [
  // Greek heads
  ['phage', [['phagy', 'n.', 'the eating of {}'], ['phagous', 'adj.', '{}-eating'], ['phagic', 'adj.', 'of the eating of {}']]],
  ['phagy', [['phage', 'n.', 'eater of {}'], ['phagous', 'adj.', '{}-eating'], ['phagic', 'adj.', 'of the eating of {}']]],
  ['phagous', [['phage', 'n.', 'eater of {}'], ['phagy', 'n.', 'the eating of {}']]],
  ['phile', [['philia', 'n.', 'love of {}'], ['philic', 'adj.', '{}-loving'], ['philiac', 'n.', 'one with a love of {}']]],
  ['philia', [['phile', 'n.', 'lover of {}'], ['philic', 'adj.', '{}-loving']]],
  ['philic', [['phile', 'n.', 'lover of {}'], ['philia', 'n.', 'love of {}']]],
  ['phobia', [['phobe', 'n.', 'one who fears {}'], ['phobic', 'adj.', 'fearful of {}']]],
  ['phobe', [['phobia', 'n.', 'fear of {}'], ['phobic', 'adj.', 'fearful of {}']]],
  ['phobic', [['phobia', 'n.', 'fear of {}'], ['phobe', 'n.', 'one who fears {}']]],
  ['logy', [['logist', 'n.', 'student of {}'], ['logical', 'adj.', 'of the study of {}'], ['logic', 'adj.', 'of the study of {}']]],
  ['logist', [['logy', 'n.', 'study of {}'], ['logical', 'adj.', 'of the study of {}']]],
  ['logical', [['logy', 'n.', 'study of {}'], ['logically', 'adv.', 'as regards the study of {}']]],
  ['graphy', [['grapher', 'n.', 'one who writes about {}'], ['graphic', 'adj.', 'of writing about {}'], ['graphical', 'adj.', 'of writing about {}']]],
  ['graph', [['graphy', 'n.', 'writing about {}'], ['graphic', 'adj.', 'of writing about {}'], ['grapher', 'n.', 'one who writes about {}']]],
  ['grapher', [['graphy', 'n.', 'writing about {}'], ['graphic', 'adj.', 'of writing about {}']]],
  ['graphic', [['graphy', 'n.', 'writing about {}'], ['graphically', 'adv.', 'by way of writing about {}']]],
  ['meter', [['metry', 'n.', 'measurement of {}'], ['metric', 'adj.', 'of measuring {}']]],
  ['metry', [['meter', 'n.', 'measurer of {}'], ['metric', 'adj.', 'of measuring {}']]],
  ['metric', [['metry', 'n.', 'measurement of {}'], ['meter', 'n.', 'measurer of {}']]],
  ['scope', [['scopy', 'n.', 'examination of {}'], ['scopic', 'adj.', 'of viewing {}']]],
  ['scopy', [['scope', 'n.', 'instrument for viewing {}'], ['scopic', 'adj.', 'of viewing {}']]],
  ['cracy', [['crat', 'n.', 'partisan of rule by {}'], ['cratic', 'adj.', 'of rule by {}']]],
  ['crat', [['cracy', 'n.', 'rule by {}'], ['cratic', 'adj.', 'of rule by {}']]],
  ['mania', [['maniac', 'n.', 'one obsessed with {}'], ['maniacal', 'adj.', 'obsessed with {}']]],
  ['maniac', [['mania', 'n.', 'obsession with {}'], ['maniacal', 'adj.', 'obsessed with {}']]],
  ['pathy', [['path', 'n.', 'one of {}-feeling'], ['pathic', 'adj.', 'of {}-feeling']]],
  ['path', [['pathy', 'n.', '{}-feeling'], ['pathic', 'adj.', 'of {}-feeling']]],
  ['itis', [['itic', 'adj.', 'of inflammation of {}']]],
  ['osis', [['otic', 'adj.', 'in a condition of {}']]],
  ['oid', [['oidal', 'adj.', 'resembling {}']]],
  // Latin heads
  ['vore', [['vorous', 'adj.', '{}-devouring'], ['vory', 'n.', 'the eating of {}']]],
  ['vorous', [['vore', 'n.', 'eater of {}'], ['vory', 'n.', 'the eating of {}']]],
  ['cide', [['cidal', 'adj.', 'killing {}']]],
  // general endings
  ['ism', [['ist', 'n.', 'an adherent of {w}'], ['istic', 'adj.', 'characteristic of {w}']]],
  ['ist', [['ism', 'n.', 'the doctrine of the {w}'], ['istic', 'adj.', 'characteristic of a {w}']]],
  ['ize', [['ization', 'n.', 'the act of {ing}'], ['izer', 'n.', 'one who {s}']]],
  ['ise', [['isation', 'n.', 'the act of {ing}'], ['iser', 'n.', 'one who {s}']]],
  ['ical', [['ically', 'adv.', 'in a {w} manner']]],
  ['ic', [['ical', 'adj.', 'of the {w} kind'], ['ically', 'adv.', 'in a {w} manner'], ['icity', 'n.', 'the quality of being {w}'], ['icize', 'v.', 'to make {w}']]],
  ['al', [['ally', 'adv.', 'in a {w} manner'], ['ality', 'n.', 'the quality of being {w}'], ['alize', 'v.', 'to make {w}'], ['alism', 'n.', 'the doctrine of the {w}']]],
  ['ous', [['ously', 'adv.', 'in a {w} manner'], ['ousness', 'n.', 'the quality of being {w}']]],
  ['ive', [['ively', 'adv.', 'in a {w} manner'], ['ivity', 'n.', 'the quality of being {w}']]],
  ['able', [['ably', 'adv.', 'in a {w} manner'], ['ability', 'n.', 'the quality of being {w}']]],
  ['ible', [['ibly', 'adv.', 'in a {w} manner'], ['ibility', 'n.', 'the quality of being {w}']]],
  ['ion', [['ional', 'adj.', 'relating to {w}'], ['ionist', 'n.', 'an advocate of {w}']]],
  ['ate', [['ation', 'n.', 'the act of {ing}'], ['ative', 'adj.', 'tending to {w}'], ['ator', 'n.', 'one who {s}']]],
  ['ent', [['ence', 'n.', 'the quality of being {w}'], ['ently', 'adv.', 'in a {w} manner']]],
  ['ant', [['ance', 'n.', 'the quality of being {w}'], ['antly', 'adv.', 'in a {w} manner']]],
  ['ment', [['mental', 'adj.', 'relating to {w}'], ['mentation', 'n.', 'the process of {w}']]],
  ['ful', [['fully', 'adv.', 'in a {w} manner'], ['fulness', 'n.', 'the quality of being {w}']]],
  ['less', [['lessly', 'adv.', 'in a {w} manner'], ['lessness', 'n.', 'the state of being {w}']]],
  ['ia', [['ic', 'adj.', 'affected by {w}'], ['iac', 'n.', 'one affected by {w}']]],
  ['y', [['ic', 'adj.', 'relating to {w}'], ['ist', 'n.', 'a practitioner of {w}'], ['ize', 'v.', 'to practise {w}']]],
]

// Longest endings first, so "logical" is read before "ical" and "al".
FAMILIES.sort((a, b) => b[0].length - a[0].length)

export type Derivation = { from: string; to: string; pos: string; gloss: string | null }

const sense = (m: Morpheme) => m.gloss.split(/[,;]/)[0].trim()
const ing = (w: string) => (/[^e]e$/.test(w) ? w.slice(0, -1) : w) + 'ing'
const third = (w: string) =>
  /(s|x|z|ch|sh)$/.test(w) ? w + 'es' : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's'

// The ending must fall on a boundary the parse found: chron·o·phage ends
// in "phage", bio·log·y in "logy", but "happy" is not happ·y.
export function derivations(word: string, pieces: Piece[]): Derivation[] {
  const w = word.toLowerCase()
  const ends = new Map<string, number>() // ending → pieces it spans
  let tail = ''
  for (let k = pieces.length - 1; k >= 0; k--) {
    tail = pieces[k].text + tail
    ends.set(tail, pieces.length - k)
  }
  for (const [from, rules] of FAMILIES) {
    const span = ends.get(from)
    if (span === undefined || w.length - from.length < 2) continue
    // Roots fill the template (eater of flesh); prefixes go in front of
    // the whole, as the prefixed suggestions read (over + eater of flesh).
    const parts = pieces.slice(0, pieces.length - span).flatMap((p) => (p.morpheme ? [p.morpheme] : []))
    const before = parts.filter((m) => m.role !== 'prefix').map(sense)
    const prefixes = parts.filter((m) => m.role === 'prefix').map(sense)
    const fill = (g: string) => {
      if (g.includes('{}') && before.length === 0) return null
      const filled = g
        .replace('{}', before.join(' '))
        .replace('{w}', w)
        .replace('{ing}', ing(w))
        .replace('{s}', third(w))
      return g.includes('{}') && prefixes.length ? `${prefixes.join(' + ')} + ${filled}` : filled
    }
    return rules
      .filter(([to]) => !w.endsWith(to))
      .map(([to, pos, gloss]) => ({ from, to, pos, gloss: fill(gloss) }))
  }
  return []
}

// The spelling of a prefix before `next`: a variant that ends in its first
// letter (ad → af before f), a nasal turned labial before b, m, p (in → im),
// Greek an- before a vowel, and a stem without its final vowel before a
// vowel (anti → ant-acid).
export function assimilate(m: Morpheme, next: string): string {
  const c = next[0]
  const [main, ...variants] = m.forms
  const vowel = /[aeiouy]/.test(c)
  // Same length, last letter changed: ad → af, sub → suc (but not sub → sus,
  // which goes before c, p and t, not before s).
  const doubled = variants.find((f) => f.length === main.length && f.endsWith(c) && c !== 's')
  if (doubled && !vowel) return doubled
  if (/[bmp]/.test(c)) {
    const labial = variants.find((f) => f.endsWith('m'))
    if (labial && main.endsWith('n')) return labial
  }
  if (vowel) {
    if (main === 'a' && variants.includes('an')) return 'an'
    // anti → ant-acid, con → co-operate
    const bare = variants.find((f) => f === main.slice(0, -1))
    if (bare) return bare
  }
  return main
}

// The joining for a combining form used in front: Greek -o-, Latin -i-,
// unless it already ends in a vowel or the next part begins with one.
export function combining(m: Morpheme, next: string): string {
  const form = m.forms[0]
  if (/[aeiouy]$/.test(form) || /^[aeiouy]/.test(next)) return form
  return form + (m.origin === 'la' ? 'i' : 'o')
}

// What could go in front of a word, before any ranking: every prefix, and
// the roots that serve as first elements (pseudo-, proto-, tele-, micro-).
export const FRONT_ROOTS = new Set(
  'auto bio chrom chron cosm geo hetero homo hydr macro mega micro mono neo ortho pan phil phot poly proto pseud psych tele therm xen'.split(
    ' ',
  ),
)
export const FAVOURED_PREFIXES =
  'un re pre anti hyper meta proto neo pseud co inter trans post sub super multi poly mono auto micro macro mega para dis mis syn tele counter ultra'.split(
    ' ',
  )

export function front(m: Morpheme, next: string): string | null {
  if (m.role === 'prefix') return assimilate(m, next)
  if (m.role === 'root' && FRONT_ROOTS.has(m.forms[0])) return combining(m, next)
  return null
}
