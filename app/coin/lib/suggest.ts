// Everything the word under the caret could become, in four kinds, each
// worked out in full: the word it would make, how that word parses and
// reads, whether it is a real word already (and how common) or a coinage,
// and real words that show the same part at work.

import { read, type Analysis, type Option } from './analyze.ts'
import type { Attested } from './attested.ts'
import { derivations, FAVOURED_PREFIXES, front } from './derive.ts'
import { LEXICON } from './lexicon.ts'
import { parseLine, sense } from './present.ts'

export type Suggestion = Option & {
  result: string // the word it would make
  parse: string // chron·o·phag·y
  reading: string | null // ‘the eating of time’
  tier: number | null | undefined // SCOWL size class; null: not a word yet; undefined: list not loaded
  examples: string[] // real words with the same part
}

export type Section = { kind: Option['kind']; title: string; items: Suggestion[] }

const TITLES: Record<Option['kind'], string> = {
  complete: 'Completions',
  next: 'Continuations',
  derive: 'Derivatives',
  prefix: 'Prefixes',
}
const LIMIT = { complete: 8, next: 8, derive: 6, prefix: 6 }

// The word the option makes of `word`.
export const apply = (word: string, o: Option) =>
  o.kind === 'prefix' ? o.insert + word : word.slice(0, word.length - o.replace) + o.insert

function enrich(word: string, o: Option, attested: Attested | null): Suggestion {
  const result = apply(word.toLowerCase(), o)
  const a = read(result)
  // Real words with the same ending, for a derivative; otherwise real words
  // built on the same morpheme; the lexicon's own examples if neither.
  let examples = attested && o.kind === 'derive' ? attested.endingWith(o.insert, 4, result) : []
  if (examples.length === 0 && attested) examples = attested.kin(o.morpheme, 4, result)
  if (examples.length === 0) examples = o.morpheme.examples.filter((w) => w !== result)
  return {
    ...o,
    result,
    parse: parseLine(a, result),
    reading: o.gloss ?? a?.literal ?? (o.kind === 'prefix' ? `${sense(o.morpheme)} + ${word.toLowerCase()}` : null),
    tier: attested ? attested.tier(result) : undefined,
    examples: examples.slice(0, 3),
  }
}

function derived(word: string, analysis: Analysis): Option[] {
  const w = word.toLowerCase()
  const last = analysis.pieces.findLast((p) => p.morpheme)?.morpheme
  if (!last) return []
  return derivations(w, analysis.pieces).map((d) => {
    const result = w.slice(0, w.length - d.from.length) + d.to
    const m = read(result)?.pieces.findLast((p) => p.morpheme)?.morpheme ?? last
    return { morpheme: m, kind: 'derive', label: d.to, insert: d.to, replace: d.from.length, pos: d.pos, gloss: d.gloss }
  })
}

// Prefixes that make real words first (in + possible), then the productive
// ones, then those of the word's own language.
function prefixed(word: string, analysis: Analysis | null, attested: Attested | null): Option[] {
  const w = word.toLowerCase()
  const origin = analysis?.pieces.find((p) => p.morpheme)?.morpheme?.origin
  const seen = new Set<string>()
  const scored: { o: Option; score: number }[] = []
  for (const m of LEXICON) {
    const text = front(m, w)
    if (!text || seen.has(text) || w.startsWith(text)) continue
    seen.add(text)
    const tier = attested?.tier(text + w) ?? null
    const favoured = FAVOURED_PREFIXES.indexOf(m.forms[0])
    const score =
      (tier !== null ? 100 - tier : 0) +
      (favoured >= 0 ? 10 - favoured / 4 : 0) +
      (m.origin === origin ? 2 : 0) +
      (m.role === 'prefix' ? 1 : 0)
    scored.push({ o: { morpheme: m, kind: 'prefix', label: text + '-', insert: text, replace: 0 }, score })
  }
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, LIMIT.prefix)
    .map(({ o }) => o)
}

export function suggest(word: string, analysis: Analysis | null, attested: Attested | null): Section[] {
  const sections: Section[] = []
  const push = (kind: Option['kind'], options: Option[]) => {
    const items = options.slice(0, LIMIT[kind]).map((o) => enrich(word, o, attested))
    if (items.length) sections.push({ kind, title: TITLES[kind], items })
  }
  if (analysis) {
    push('complete', analysis.options.filter((o) => o.kind === 'complete'))
    push('next', analysis.options.filter((o) => o.kind === 'next'))
    if (!analysis.pending) push('derive', derived(word, analysis))
  }
  // Prefixes go before a word that stands alone, not before a bare prefix.
  const whole = analysis ? !analysis.pending && analysis.pieces.at(-1)?.morpheme?.role !== 'prefix' : !!attested?.tier(word)
  if (whole && word.length >= 3) push('prefix', prefixed(word, analysis, attested))
  return sections
}
