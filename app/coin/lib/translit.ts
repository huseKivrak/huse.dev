// Ancient Greek → Latin letters, in the Latinized style English spelling
// follows (κ → c, χ → ch, υ → y, αι → ae), so χρόνος reads "chronos" and
// ψυχή reads "psychē": the spelling you will recognize inside English words.
//
// Works letter by letter, so the editor can also show which Greek letter
// each English letter came from (see align.ts).

export type Pair = { src: string; out: string }

const LETTERS: Record<string, string> = {
  α: 'a', β: 'b', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'ē', θ: 'th', ι: 'i',
  κ: 'c', λ: 'l', μ: 'm', ν: 'n', ξ: 'x', ο: 'o', π: 'p', ρ: 'r', σ: 's',
  ς: 's', τ: 't', υ: 'y', φ: 'ph', χ: 'ch', ψ: 'ps', ω: 'ō',
}

// Pairs read as one sound: diphthongs, and γ before a velar, which is a nasal.
const PAIRS: Record<string, string> = {
  αι: 'ae', οι: 'oe', ει: 'ei', αυ: 'au', ευ: 'eu', ου: 'ou', ηυ: 'ēu',
  γγ: 'ng', γκ: 'nc', γχ: 'nch', γξ: 'nx',
}

const ROUGH = '\u0314' // combining rough breathing
const DASIA = '\u1ffe' // the rough breathing as a mark of its own: ῾

const base = (unit: string) => unit.normalize('NFD')[0].toLowerCase()
const rough = (unit: string) => unit.normalize('NFD').includes(ROUGH)
// The letter without its rough breathing, once the breathing has a pair of its own.
const smooth = (unit: string) => unit.normalize('NFD').replace(ROUGH, '').normalize('NFC')

// One Greek word as letter-sized pairs: χρόνος → χ:ch ρ:r ό:o ν:n ο:o ς:s.
// A rough breathing becomes a pair of its own, ῾:h, so ὑπέρ → ῾:h υ:y π:p…
export function greekPairs(word: string): Pair[] {
  const units: string[] = []
  for (const ch of word.normalize('NFC')) {
    if (/\p{M}/u.test(ch) && units.length) units[units.length - 1] += ch
    else if (/\p{Script=Greek}/u.test(ch)) units.push(ch)
  }
  const pairs: Pair[] = []
  for (let i = 0; i < units.length; i++) {
    const next = units[i + 1]
    const two = next ? PAIRS[base(units[i]) + base(next)] : undefined
    let src = two ? units[i] + next : units[i]
    let out = two ?? LETTERS[base(units[i])] ?? base(units[i])
    if (i === 0 && base(units[i]) === 'ρ') {
      out = 'rh' // initial ρ is always ῥ
    } else if (rough(src)) {
      pairs.push({ src: DASIA, out: 'h' })
      src = smooth(src)
    }
    pairs.push({ src, out })
    if (two) i++
  }
  return pairs
}

export function translit(greek: string): string {
  return greek.replace(/\p{Script=Greek}[\p{Script=Greek}\p{M}]*/gu, (word) =>
    greekPairs(word)
      .map((p) => p.out)
      .join(''),
  )
}
