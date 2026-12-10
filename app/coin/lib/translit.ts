// Ancient Greek → Latin letters, in the Latinized style English spelling
// follows (κ → c, χ → ch, υ → y, αι → ae), so χρόνος reads "chronos" and
// ψυχή reads "psychē": the spelling you will recognize inside English words.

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

const VOWELS = 'αεηιουω'
const ROUGH = '̔' // the rough breathing: an h before the word

function word(greek: string): string {
  let letters = ''
  let rough = false
  for (const ch of greek.normalize('NFD').toLowerCase()) {
    // A rough breathing on the opening vowels (or on ρ) sounds an h.
    if (ch === ROUGH && ![...letters].some((l) => !VOWELS.includes(l))) rough = true
    if (/\p{M}/u.test(ch)) continue // accents, breathings, iota subscript
    letters += ch
  }
  let out = ''
  for (let i = 0; i < letters.length; i++) {
    const pair = PAIRS[letters.slice(i, i + 2)]
    if (pair) {
      out += pair
      i++
    } else {
      out += LETTERS[letters[i]] ?? letters[i]
    }
  }
  if (out.startsWith('r')) return 'rh' + out.slice(1) // initial ρ is always ῥ
  return rough ? 'h' + out : out
}

export function translit(greek: string): string {
  return greek.replace(/\p{Script=Greek}[\p{Script=Greek}\p{M}]*/gu, word)
}
