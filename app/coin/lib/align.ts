// Which source letter each English letter of a morpheme came from:
// chron ← χρόνος reads c·h ← χ, r ← ρ, o ← ό, n ← ν, and the h of hyper
// is the rough breathing ῾ of ὑπέρ. Where the spellings part ways (the e
// of phyte against φυτόν) the rest of the form is left unaligned.

import type { Morpheme } from './lexicon.ts'
import { greekPairs, type Pair } from './translit.ts'

export type Seg = { text: string; src: string }

// The English spellings a source letter can take, most literal first.
const SPELLINGS: Record<string, string[]> = {
  c: ['c', 'k'],
  ch: ['ch', 'kh', 'c'],
  y: ['y', 'u'],
  i: ['i', 'j', 'y'],
  u: ['u', 'v'],
  ae: ['ae', 'e'],
  oe: ['oe', 'e'],
  ei: ['ei', 'i', 'e'],
  ou: ['ou', 'u'],
  rh: ['rh', 'r'],
  // Old English and Norse letters
  þ: ['th'],
  ð: ['th'],
  æ: ['a', 'ae', 'e'],
  ƿ: ['w'],
}

const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

function pairs(word: string, greek: boolean): Pair[] {
  if (greek) return greekPairs(word)
  return [...word.normalize('NFC')]
    .filter((ch) => /\p{L}/u.test(ch))
    .map((ch) => ({ src: ch, out: plain(ch) }))
}

function alignWith(form: string, source: Pair[]): { segs: Seg[]; matched: number } {
  const segs: Seg[] = []
  let at = 0
  for (const p of source) {
    if (at >= form.length) break
    const spelled = (SPELLINGS[plain(p.out)] ?? [plain(p.out)]).find((s) => form.startsWith(s, at))
    if (!spelled) break
    segs.push({ text: spelled, src: p.src })
    at += spelled.length
  }
  const matched = at
  for (; at < form.length; at++) segs.push({ text: form[at], src: '' })
  return { segs, matched }
}

// The cited source can list several words (παῖς, παιδός; carō, carnis):
// the stem often shows best in the second, so take whichever explains most.
export function align(form: string, m: Morpheme): Seg[] {
  const words = m.source
    .split(/[,;]\s*/)
    .map((w) => w.replace(/-/g, '').trim())
    .filter(Boolean)
  let best = alignWith(form, [])
  for (const word of words) {
    const tried = alignWith(form, pairs(word, m.origin === 'grc'))
    if (tried.matched > best.matched) best = tried
  }
  return best.segs
}
