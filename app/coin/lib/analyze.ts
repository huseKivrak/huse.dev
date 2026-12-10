// Reads the word being typed as a chain of morphemes from the lexicon.
//
// A word is parsed as  prefix* (root (link)?)+ suffix*  where a link is the
// connecting vowel of classical compounds (chron·o·logy, carn·i·vore). The
// parse is a cheapest-path search over the letters: every morpheme costs 1,
// so fewer, longer pieces win, with small penalties for one- and two-letter
// forms (they match by accident) and for switching source language mid-word.
//
// When the whole word does not parse, the longest parsable start is kept and
// the rest is treated as a morpheme still being typed: `pending`, with the
// morphemes it could become offered as completions.

import { LEXICON, PRODUCTIVE, type Morpheme, type Role } from './lexicon.ts'

export type Piece = {
  text: string
  morpheme: Morpheme | null // null for a linking vowel
  alts: Morpheme[] // other morphemes spelled the same way: ped = child or foot
}

export type Option = {
  morpheme: Morpheme
  // complete: finish the morpheme being typed; next: add one after a root;
  // derive: change the ending (phage → phagy); prefix: put one in front.
  kind: 'complete' | 'next' | 'derive' | 'prefix'
  label: string
  insert: string // text to put at the end of the word (at its start, for a prefix)...
  replace: number // ...in place of this many of its last letters
  pos?: string // part of speech of the result, when the option decides it
  gloss?: string | null // reading of the result, when the option decides it
}

export type Analysis = {
  word: string
  pieces: Piece[]
  pending: string
  options: Option[]
  literal: string | null // "eater of time", when the parts compose cleanly
  hybrid: boolean // Greek and Latin in one word, like television
}

// Where the parse is: P before any root (prefixes only), R after a root,
// L after a linking vowel, S among the suffixes.
type Phase = 'P' | 'R' | 'L' | 'S'

const NEXT: Record<Phase, Partial<Record<Role, Phase>>> = {
  P: { prefix: 'P', root: 'R' },
  R: { root: 'R', suffix: 'S' },
  L: { root: 'R', suffix: 'S' },
  S: { suffix: 'S' },
}

type State = { cost: number; phase: Phase; pieces: Piece[]; last: Morpheme | null }

const ENTRIES = LEXICON.flatMap((m) => m.forms.map((form) => ({ form, m })))

const BY_FORM = new Map<string, Morpheme[]>()
for (const { form, m } of ENTRIES) BY_FORM.set(form, [...(BY_FORM.get(form) ?? []), m])

// Common words that would only ever show noise.
const QUIET = new Set(
  `a an the and or but if of to in on at by for with from as is are was were be
  been it its this that these those i me my we our you your he him his she her
  they them their not no so do does did have has had will would can could
  should there then than what which who when where how all any some one up out
  over under into about`.split(/\s+/),
)

const MAX_OPTIONS = 8

// The cheapest parse of every prefix of `w`, per phase.
function chart(w: string): Map<Phase, State>[] {
  const cells = Array.from({ length: w.length + 1 }, () => new Map<Phase, State>())
  const relax = (at: number, s: State) => {
    const best = cells[at].get(s.phase)
    if (!best || s.cost < best.cost) cells[at].set(s.phase, s)
  }
  cells[0].set('P', { cost: 0, phase: 'P', pieces: [], last: null })
  for (let i = 0; i < w.length; i++) {
    for (const s of cells[i].values()) {
      for (const { form, m } of ENTRIES) {
        const phase = NEXT[s.phase][m.role]
        if (!phase || !w.startsWith(form, i)) continue
        let cost = s.cost + 1
        if (form.length <= 2) cost += 0.4
        if (s.last && s.last.origin !== m.origin) cost += 0.3
        const piece = { text: form, morpheme: m, alts: [] }
        relax(i + form.length, { cost, phase, pieces: [...s.pieces, piece], last: m })
      }
      if (s.phase === 'R' && (w[i] === 'o' || w[i] === 'i')) {
        const piece = { text: w[i], morpheme: null, alts: [] }
        relax(i + 1, { ...s, cost: s.cost + 0.2, phase: 'L', pieces: [...s.pieces, piece] })
      }
    }
  }
  return cells
}

function cheapest(states: Iterable<State>): State | null {
  let best: State | null = null
  for (const s of states) if (!best || s.cost < best.cost) best = s
  return best
}

// Morphemes that `tail` could be the start of, given what came before.
function completions(tail: string, s: State): Option[] {
  const best = new Map<Morpheme, { form: string; score: number }>()
  for (const { form, m } of ENTRIES) {
    if (!NEXT[s.phase][m.role] || form.length <= tail.length || !form.startsWith(tail)) continue
    // Nearer completions first, but a morpheme's main form over its stem:
    // phage rather than phag.
    let score = -0.1 * (form.length - tail.length)
    if (form === m.forms[0]) score += 0.3
    if (s.last && s.last.origin === m.origin) score += 2
    if (s.phase !== 'P' && m.head) score += 1
    const seen = best.get(m)
    if (!seen || score > seen.score) best.set(m, { form, score })
  }
  return [...best]
    .sort(([, a], [, b]) => b.score - a.score || a.form.localeCompare(b.form))
    .slice(0, MAX_OPTIONS)
    .map(([m, { form }]) => ({
      morpheme: m,
      kind: 'complete' as const,
      label: form,
      insert: form,
      replace: tail.length,
    }))
}

// The connecting vowel between a classical root and what follows it:
// chron + logy → chron-o-logy, carn + vore → carn-i-vore.
export function linkVowel(prev: Piece, next: Morpheme, form: string): string {
  const m = prev.morpheme
  if (!m || m.role !== 'root') return ''
  if (next.origin !== 'grc' && next.origin !== 'la') return ''
  if (/[aeiouy]$/.test(prev.text) || /^[aeiouy]/.test(form)) return ''
  return m.origin === 'la' ? 'i' : 'o'
}

// What could come after a root: endings that make a compound of it
// (chron → chronology). Nothing after a suffix yet: chaining them needs
// spelling rules (-ible → -ibility, -ic → -ically) the lexicon lacks.
function nextOptions(pieces: Piece[], phase: Phase): Option[] {
  const prev = pieces.at(-1)
  const last = pieces.findLast((p) => p.morpheme)?.morpheme
  if (!prev || !last || last.head || (phase !== 'R' && phase !== 'L')) return []
  const fits = (m: Morpheme) => m.role === 'suffix' || (m.role === 'root' && !!m.head)
  return LEXICON.filter(fits)
    .map((m) => ({ m, score: (m.origin === last.origin ? 2 : 0) + (m.head ? 1 : 0) + productivity(m) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_OPTIONS)
    .map(({ m }) => {
      const form = m.forms[0]
      const insert = (phase === 'R' ? linkVowel(prev, m, form) : '') + form
      return { morpheme: m, kind: 'next' as const, label: '+' + insert, insert, replace: 0 }
    })
}

// What could come after a prefix: roots, its own language's first, and
// those that make a whole word by themselves (hyper + phobia) before stems.
function rootOptions(pieces: Piece[]): Option[] {
  const last = pieces.at(-1)?.morpheme
  if (!last) return []
  return LEXICON.filter((m) => m.role === 'root')
    .map((m, i) => ({ m, score: (m.origin === last.origin ? 2 : 0) + (m.head ? 1 : 0) - i / 1e4 }))
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_OPTIONS)
    .map(({ m }) => ({ morpheme: m, kind: 'next' as const, label: '+' + m.forms[0], insert: m.forms[0], replace: 0 }))
}

// 1 for the most productive ending, falling towards 0; 0 if not listed.
function productivity(m: Morpheme): number {
  const rank = PRODUCTIVE.indexOf(m.forms[0])
  return rank < 0 ? 0 : 1 - rank / PRODUCTIVE.length
}

const sense = (m: Morpheme) => m.gloss.split(/[,;]/)[0].trim()

// "phage" heads "chron·o·phage": it reads as eater of time. Only attempted
// for roots followed by one head, where the composition is unambiguous.
function literal(pieces: Piece[]): string | null {
  const content = pieces.flatMap((p) => (p.morpheme ? [p.morpheme] : []))
  const head = content.at(-1)
  const rest = content.slice(0, -1)
  if (!head?.head || rest.length === 0 || rest.some((m) => m.role !== 'root')) return null
  return head.head.replace('{}', rest.map(sense).join(' '))
}

function withAlts(pieces: Piece[]): Piece[] {
  return pieces.map((p) => {
    const m = p.morpheme
    if (!m) return p
    const alts = (BY_FORM.get(p.text) ?? []).filter((o) => o !== m && o.role === m.role)
    return { ...p, alts }
  })
}

// Words too short or too common to be worth reading.
export const isQuiet = (word: string) => word.length < 2 || QUIET.has(word.toLowerCase())

export function analyze(input: string): Analysis | null {
  const w = input.toLowerCase()
  if (isQuiet(w)) return null
  const cells = chart(w)

  const done = cheapest(cells[w.length].values())
  if (done) {
    // Only prefixes so far ("hyp"): more likely a word still being started,
    // but a whole prefix ("hyper") can also take its root now.
    const options =
      done.phase === 'P'
        ? [...completions(w, cells[0].get('P')!), ...rootOptions(done.pieces)].slice(0, MAX_OPTIONS)
        : nextOptions(done.pieces, done.phase)
    const pieces = withAlts(done.pieces)
    return { word: input, pieces, pending: '', options, literal: literal(pieces), hybrid: hybrid(pieces) }
  }

  for (let k = w.length - 1; k >= 0; k--) {
    const states = [...cells[k].values()].sort((a, b) => a.cost - b.cost)
    for (const s of states) {
      const options = completions(w.slice(k), s)
      if (options.length === 0) continue
      const pieces = withAlts(s.pieces)
      return { word: input, pieces, pending: w.slice(k), options, literal: null, hybrid: hybrid(pieces) }
    }
  }
  return null
}

// Judged on roots and prefixes: suffixes like -ist and -ize are Greek too,
// but long since naturalized, so somnambulist doesn't count.
function hybrid(pieces: Piece[]): boolean {
  const origins = new Set(pieces.map((p) => p.morpheme?.role !== 'suffix' && p.morpheme?.origin))
  return origins.has('grc') && origins.has('la')
}

// Readings never change for a given word, so each is worked out once.
const readings = new Map<string, Analysis | null>()
export function read(word: string): Analysis | null {
  const key = word.toLowerCase()
  if (!readings.has(key)) readings.set(key, analyze(key))
  return readings.get(key) ?? null
}

// The run of letters around the caret.
export function wordAt(text: string, caret: number) {
  const letter = /\p{L}/u
  let start = caret
  let end = caret
  while (start > 0 && letter.test(text[start - 1])) start--
  while (end < text.length && letter.test(text[end])) end++
  return start === end ? null : { start, end, word: text.slice(start, end) }
}
