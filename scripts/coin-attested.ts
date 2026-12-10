// Builds public/coin/attested.json, the real-word data /coin reads:
//
// - words: English words from SCOWL (via the wordlist-english package) by
//   size class, 10 (the commonest) to 60 (rare). Letters a–z only, so no
//   proper nouns, possessives or abbreviations.
// - kin: for each morpheme in the lexicon, real words built on it, the
//   commonest first.
//
// Run after changing the lexicon:  node scripts/coin-attested.ts

import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { analyze } from '../app/coin/lib/analyze.ts'
import { LEXICON, type Morpheme } from '../app/coin/lib/lexicon.ts'

const require = createRequire(import.meta.url)
const TIERS = [10, 20, 35, 40, 50, 55, 60]
const KIN = 30 // words kept per morpheme

const tierOf = new Map<string, number>()
const words: Record<string, string> = {}
for (const tier of TIERS) {
  const list: string[] = require(`wordlist-english/english-words-${tier}.json`)
  const kept = list.filter((w) => /^[a-z]+$/.test(w) && !tierOf.has(w))
  for (const w of kept) tierOf.set(w, tier)
  words[tier] = kept.join(' ')
}

// A real word counts as kin of a morpheme when the parser reads it there
// (a piece of a convincing full parse, or a piece of four letters or more in
// a partial one), or when one of its longer spellings shows plainly: a root
// anywhere, a prefix at the start, a suffix at the end. The lexicon's own
// examples come first.
const kin = new Map<Morpheme, Set<string>>()
const add = (m: Morpheme, w: string) => {
  if (!kin.has(m)) kin.set(m, new Set())
  kin.get(m)!.add(w)
}
const full = new Set<string>()

// A full parse convinces when it has a root, two parts or more, at most one
// of them two letters or less, and doesn't end on a bare root that is really
// an inflection (ap·ed, top·ped).
function convincing(pieces: NonNullable<ReturnType<typeof analyze>>['pieces'], w: string) {
  const parts = pieces.flatMap((p) => (p.morpheme ? [p] : []))
  const last = parts.at(-1)
  return (
    parts.length >= 2 &&
    parts.some((p) => p.morpheme!.role === 'root') &&
    parts.filter((p) => p.text.length <= 2).length <= 1 &&
    !(last && last.morpheme!.role === 'root' && !last.morpheme!.head && /(ed|ing|s)$/.test(w))
  )
}

for (const w of tierOf.keys()) {
  const a = analyze(w)
  if (a) {
    const whole = a.pending === '' && convincing(a.pieces, w)
    if (whole) full.add(w)
    for (const p of a.pieces) {
      if (!p.morpheme || p.text.length < 2) continue
      if (whole || p.text.length >= 4) add(p.morpheme, w)
    }
  }
  for (const m of LEXICON) {
    for (const form of m.forms) {
      if (form.length < 4) continue
      const hit =
        m.role === 'prefix'
          ? w.startsWith(form) && w.length - form.length >= 3
          : m.role === 'suffix'
            ? w.endsWith(form) && w.length - form.length >= 3
            : w.includes(form)
      if (hit) add(m, w)
    }
  }
}

const out: Record<string, string> = {}
for (const m of LEXICON) {
  const curated = new Set(m.examples.filter((w) => tierOf.has(w)))
  for (const w of curated) add(m, w)
  const list = [...(kin.get(m) ?? [])].sort(
    (a, b) =>
      Number(curated.has(b)) - Number(curated.has(a)) ||
      tierOf.get(a)! - tierOf.get(b)! ||
      Number(full.has(b)) - Number(full.has(a)) ||
      a.length - b.length ||
      a.localeCompare(b),
  )
  // One of each family: chronicle, not chronicled and chronicles too.
  const kept: string[] = []
  for (const w of list) {
    if (kept.length === KIN) break
    const inflection = kept.some(
      (k) => (w.startsWith(k) && w.length - k.length <= 3) || (k.endsWith('e') && w === k.slice(0, -1) + 'ing'),
    )
    if (!inflection) kept.push(w)
  }
  out[m.id] = kept.join(' ')
}

mkdirSync('public/coin', { recursive: true })
writeFileSync(
  'public/coin/attested.json',
  JSON.stringify({
    source: 'SCOWL (Spell Checker Oriented Word Lists), © 2000–2016 Kevin Atkinson; see public/coin/SCOWL.txt',
    tiers: TIERS,
    words,
    kin: out,
  }),
)
console.log(`${tierOf.size} words, ${full.size} fully parsed, kin for ${Object.values(out).filter(Boolean).length} morphemes`)
