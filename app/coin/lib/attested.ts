// Real English words, from SCOWL (see public/coin/attested.json and
// scripts/coin-attested.ts): whether a word is attested and how common it is,
// what real words begin with the letters typed, which differ by one letter,
// which are anagrams, and which are built on a given morpheme.

import type { Morpheme } from './lexicon.ts'

export type AttestedData = {
  tiers: number[]
  words: Record<string, string> // tier → space-separated words
  kin: Record<string, string> // morpheme id → space-separated words
}

// SCOWL size classes, read as frequency bands.
export type Band = 'core' | 'common' | 'uncommon' | 'rare'
export function band(tier: number): Band {
  if (tier <= 20) return 'core'
  if (tier <= 35) return 'common'
  if (tier <= 50) return 'uncommon'
  return 'rare'
}

export type Attested = {
  size: number
  tier: (word: string) => number | null
  lemma: (word: string) => string | null
  startingWith: (prefix: string, limit: number) => string[]
  endingWith: (suffix: string, limit: number, except?: string) => string[]
  neighbours: (word: string, limit: number) => string[]
  anagrams: (word: string, limit: number) => string[]
  kin: (m: Morpheme, limit: number, except?: string) => string[]
}

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'
const sortKey = (w: string) => [...w].sort().join('')

export function index(data: AttestedData): Attested {
  const tiers = new Map<string, number>()
  for (const t of data.tiers) for (const w of (data.words[t] ?? '').split(' ')) if (w) tiers.set(w, t)
  const sorted = [...tiers.keys()].sort()
  const tier = (w: string) => tiers.get(w.toLowerCase()) ?? null
  // Commonest first, then shortest, then alphabetical.
  const rank = (a: string, b: string) => tiers.get(a)! - tiers.get(b)! || a.length - b.length || a.localeCompare(b)

  let byLetters: Map<string, string[]> | null = null
  let reversed: string[] | null = null
  const reverse = (w: string) => [...w].reverse().join('')

  // Words from `list` (sorted) that begin with `p`.
  function from(list: string[], p: string): string[] {
    let lo = 0
    let hi = list.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (list[mid] < p) lo = mid + 1
      else hi = mid
    }
    const found: string[] = []
    for (let i = lo; i < list.length && list[i].startsWith(p); i++) found.push(list[i])
    return found
  }

  // The word an inflected form comes from, if it is in the list too:
  // cats → cat, catches → catch, categories → category, stopped → stop.
  function lemma(word: string): string | null {
    const w = word.toLowerCase()
    const stems: string[] = []
    const cut = (n: number, add = '') => stems.push(w.slice(0, -n) + add)
    if (/ie[sd]$/.test(w)) cut(3, 'y')
    if (w.endsWith('es')) cut(2)
    if (/[^s]s$/.test(w)) cut(1)
    if (w.endsWith('ed')) cut(2), cut(1)
    if (w.endsWith('ing')) cut(3), cut(3, 'e')
    if (/([^aeiou])\1(ed|ing)$/.test(w)) cut(w.endsWith('ed') ? 3 : 4)
    // caring: care rather than car; added: add rather than ad.
    const found = stems.filter((x) => x.length >= 2 && tiers.has(x))
    found.sort((a, b) => tiers.get(a)! - tiers.get(b)! || b.length - a.length)
    return found[0] ?? null
  }

  return {
    size: tiers.size,
    tier,
    lemma,

    // Inflected forms are left out when the word they inflect is listed.
    startingWith(prefix, limit) {
      const p = prefix.toLowerCase()
      return from(sorted, p)
        .filter((w) => w !== p && !lemma(w)?.startsWith(p))
        .sort(rank)
        .slice(0, limit)
    },

    endingWith(suffix, limit, except) {
      reversed ??= sorted.map(reverse).sort()
      const s = suffix.toLowerCase()
      const x = except?.toLowerCase()
      return from(reversed, reverse(s))
        .map(reverse)
        .filter((w) => w !== s && w !== x && w.length > s.length + 1)
        .sort(rank)
        .slice(0, limit)
    },

    // One edit away: a letter changed, added, dropped, or two swapped.
    neighbours(word, limit) {
      const w = word.toLowerCase()
      const seen = new Set<string>()
      const consider = (c: string) => c !== w && tiers.has(c) && seen.add(c)
      for (let i = 0; i <= w.length; i++) {
        for (const ch of ALPHABET) {
          consider(w.slice(0, i) + ch + w.slice(i))
          if (i < w.length) consider(w.slice(0, i) + ch + w.slice(i + 1))
        }
        if (i < w.length) consider(w.slice(0, i) + w.slice(i + 1))
        if (i < w.length - 1) consider(w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2))
      }
      return [...seen].sort(rank).slice(0, limit)
    },

    anagrams(word, limit) {
      if (!byLetters) {
        byLetters = new Map()
        for (const w of sorted) {
          const k = sortKey(w)
          const list = byLetters.get(k)
          if (list) list.push(w)
          else byLetters.set(k, [w])
        }
      }
      const w = word.toLowerCase()
      return (byLetters.get(sortKey(w)) ?? []).filter((a) => a !== w).sort(rank).slice(0, limit)
    },

    kin(m, limit, except) {
      const x = except?.toLowerCase()
      return (data.kin[m.id] ?? '')
        .split(' ')
        .filter((w) => w && w !== x)
        .slice(0, limit)
    },
  }
}
