// How morphemes relate to one another: counterparts that mean the same in
// another language (Gr. χρόνος and L. tempus, both "time"), and contraries
// (hyper- and hypo-, φίλος and φόβος).

import { LEXICON, type Morpheme } from './lexicon.ts'

// Glosses are written for reading, not matching: reduce each sense to a key.
const SAME: Record<string, string> = {
  badly: 'bad',
  single: 'one',
  alone: 'one',
  'look at': 'look',
  see: 'look',
  devour: 'eat',
  swallow: 'eat',
  knowledge: 'know',
  breathe: 'breath',
  writing: 'write',
  great: 'large',
  above: 'over',
  upon: 'over',
  below: 'under',
  'out of': 'out',
  outside: 'out',
  'on both sides': 'both',
  'be born': 'birth',
  'dead body': 'death',
  realm: 'world',
}

function keys(m: Morpheme): string[] {
  return m.gloss.split(/[,;]/).map((s) => {
    let k = s.trim().toLowerCase().replace(/^(the|to|a) /, '')
    k = SAME[k] ?? k
    // cutting → cut, turning → turn, loving → love, feeling → feel
    if (k.endsWith('ing') && k.length > 5) {
      let stem = k.slice(0, -3)
      if (/(.)\1$/.test(stem)) stem = stem.slice(0, -1)
      k = SAME[stem] ?? (stem.endsWith('v') ? stem + 'e' : stem)
    }
    return k
  })
}

const KEYS = new Map(LEXICON.map((m) => [m, keys(m)]))
const kind = (m: Morpheme) => (m.role === 'suffix' ? 'suffix' : 'front')

// Same sense, another language first; same-language synonyms after.
export function counterparts(m: Morpheme): Morpheme[] {
  const mine = new Set(KEYS.get(m))
  return LEXICON.filter((o) => o !== m && kind(o) === kind(m) && KEYS.get(o)!.some((k) => mine.has(k))).sort(
    (a, b) => Number(a.origin === m.origin) - Number(b.origin === m.origin),
  )
}

// Pairs by main form; "in:into" picks the Latin in- that means "in", not "not".
const PAIRS = `hyper/hypo macro/micro mega/micro endo/exo eu/dys homo/hetero mono/poly
uni/multi ante/post pre/post sub/super infra/super intra/extra bene/mal ana/cata
phile/phobia con/dis ad/ab ex/in:into pro/retro over/under ful/less
gen/mort nat/mort bio/necr vit/mort luc/umbr phot/umbr sol/lun terr/mar
hydr/pyr aqu/pyr anthrop/the auto/hetero ortho/pseud`
  .split(/\s+/)
  .map((p) => p.split('/'))

function find(spec: string): Morpheme[] {
  const [form, gloss] = spec.split(':')
  return LEXICON.filter((m) => m.forms[0] === form && (!gloss || m.gloss.includes(gloss)))
}

const CONTRARY = new Map<Morpheme, Morpheme[]>()
for (const [a, b] of PAIRS) {
  for (const x of find(a))
    for (const y of find(b)) {
      CONTRARY.set(x, [...(CONTRARY.get(x) ?? []), y])
      CONTRARY.set(y, [...(CONTRARY.get(y) ?? []), x])
    }
}

export const contraries = (m: Morpheme): Morpheme[] => CONTRARY.get(m) ?? []
