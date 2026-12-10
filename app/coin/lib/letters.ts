// Each letter's lineage, as the standard histories of the alphabet give it:
// the Phoenician letter it descends from, with its name and (traditional,
// often uncertain) meaning; the Greek letter between; what Latin and English
// did with it. Then its sounds in English and how often it turns up in
// English text (Lewand's table, per cent of letters).

export type Letter = {
  name: string // what English calls it
  phoenician: { glyph: string; name: string; meaning: string } | null
  greek: { glyph: string; name: string } | null
  note: string // how it reached the Latin alphabet, where that is not plain
  ipa: string[]
  sound: string // the first sound, described
  frequency: number
}

const P = (glyph: string, name: string, meaning: string) => ({ glyph, name, meaning })
const G = (glyph: string, name: string) => ({ glyph, name })

export const LETTERS: Record<string, Letter> = {
  a: { name: 'a', phoenician: P('𐤀', 'ʾālep', 'ox'), greek: G('Α', 'alpha'), note: '', ipa: ['æ', 'eɪ', 'ɑː', 'ə'], sound: 'near-open front unrounded vowel', frequency: 8.2 },
  b: { name: 'bee', phoenician: P('𐤁', 'bēt', 'house'), greek: G('Β', 'beta'), note: '', ipa: ['b'], sound: 'voiced bilabial plosive', frequency: 1.5 },
  c: { name: 'cee', phoenician: P('𐤂', 'gīml', 'throwing stick'), greek: G('Γ', 'gamma'), note: 'Etruscan, lacking /g/, used it for /k/; Latin kept it so', ipa: ['k', 's'], sound: 'voiceless velar plosive', frequency: 2.8 },
  d: { name: 'dee', phoenician: P('𐤃', 'dālet', 'door'), greek: G('Δ', 'delta'), note: '', ipa: ['d'], sound: 'voiced alveolar plosive', frequency: 4.3 },
  e: { name: 'e', phoenician: P('𐤄', 'hē', 'window'), greek: G('Ε', 'epsilon'), note: '', ipa: ['ɛ', 'iː', 'ə'], sound: 'open-mid front unrounded vowel', frequency: 12.7 },
  f: { name: 'ef', phoenician: P('𐤅', 'wāw', 'hook'), greek: G('Ϝ', 'digamma'), note: 'archaic Greek wau, later dropped; Latin gave it /f/', ipa: ['f'], sound: 'voiceless labiodental fricative', frequency: 2.2 },
  g: { name: 'gee', phoenician: P('𐤂', 'gīml', 'throwing stick'), greek: G('Γ', 'gamma'), note: 'C with a bar: a Latin invention of the 3rd c. BC', ipa: ['ɡ', 'dʒ'], sound: 'voiced velar plosive', frequency: 2.0 },
  h: { name: 'aitch', phoenician: P('𐤇', 'ḥēt', 'wall'), greek: G('Η', 'eta'), note: 'western Greek kept its breath, /h/', ipa: ['h'], sound: 'voiceless glottal fricative', frequency: 6.1 },
  i: { name: 'i', phoenician: P('𐤉', 'yōd', 'hand'), greek: G('Ι', 'iota'), note: '', ipa: ['ɪ', 'aɪ'], sound: 'near-close front unrounded vowel', frequency: 7.0 },
  j: { name: 'jay', phoenician: P('𐤉', 'yōd', 'hand'), greek: G('Ι', 'iota'), note: 'a long-tailed I, told apart only in the 16th c.', ipa: ['dʒ'], sound: 'voiced postalveolar affricate', frequency: 0.15 },
  k: { name: 'kay', phoenician: P('𐤊', 'kap', 'palm of the hand'), greek: G('Κ', 'kappa'), note: 'Latin kept it for a few words; C did its work', ipa: ['k'], sound: 'voiceless velar plosive', frequency: 0.77 },
  l: { name: 'el', phoenician: P('𐤋', 'lāmed', 'goad'), greek: G('Λ', 'lambda'), note: '', ipa: ['l'], sound: 'alveolar lateral approximant', frequency: 4.0 },
  m: { name: 'em', phoenician: P('𐤌', 'mēm', 'water'), greek: G('Μ', 'mu'), note: '', ipa: ['m'], sound: 'bilabial nasal', frequency: 2.4 },
  n: { name: 'en', phoenician: P('𐤍', 'nūn', 'fish'), greek: G('Ν', 'nu'), note: '', ipa: ['n', 'ŋ'], sound: 'alveolar nasal', frequency: 6.7 },
  o: { name: 'o', phoenician: P('𐤏', 'ʿayin', 'eye'), greek: G('Ο', 'omicron'), note: 'a consonant in Phoenician; Greek made it a vowel', ipa: ['ɒ', 'oʊ', 'ʌ'], sound: 'open back rounded vowel', frequency: 7.5 },
  p: { name: 'pee', phoenician: P('𐤐', 'pē', 'mouth'), greek: G('Π', 'pi'), note: '', ipa: ['p'], sound: 'voiceless bilabial plosive', frequency: 1.9 },
  q: { name: 'cue', phoenician: P('𐤒', 'qōp', 'meaning uncertain'), greek: G('Ϙ', 'koppa'), note: 'archaic Greek koppa, dropped by Greek, kept by Latin before u', ipa: ['k'], sound: 'voiceless velar plosive', frequency: 0.095 },
  r: { name: 'ar', phoenician: P('𐤓', 'rēš', 'head'), greek: G('Ρ', 'rho'), note: 'Latin added the leg that sets it apart from P', ipa: ['ɹ'], sound: 'postalveolar approximant', frequency: 6.0 },
  s: { name: 'ess', phoenician: P('𐤔', 'šīn', 'tooth'), greek: G('Σ', 'sigma'), note: '', ipa: ['s', 'z', 'ʃ'], sound: 'voiceless alveolar sibilant', frequency: 6.3 },
  t: { name: 'tee', phoenician: P('𐤕', 'tāw', 'mark'), greek: G('Τ', 'tau'), note: '', ipa: ['t'], sound: 'voiceless alveolar plosive', frequency: 9.1 },
  u: { name: 'u', phoenician: P('𐤅', 'wāw', 'hook'), greek: G('Υ', 'upsilon'), note: 'the rounded form of V, told apart only in the 16th c.', ipa: ['ʌ', 'uː', 'juː'], sound: 'open-mid back unrounded vowel', frequency: 2.8 },
  v: { name: 'vee', phoenician: P('𐤅', 'wāw', 'hook'), greek: G('Υ', 'upsilon'), note: 'Latin V stood for both u and w', ipa: ['v'], sound: 'voiced labiodental fricative', frequency: 0.98 },
  w: { name: 'double-u', phoenician: P('𐤅', 'wāw', 'hook'), greek: G('Υ', 'upsilon'), note: 'VV, a doubled V; English scribes long wrote ƿ, wynn', ipa: ['w'], sound: 'labial-velar approximant', frequency: 2.4 },
  x: { name: 'ex', phoenician: null, greek: G('Χ', 'chi'), note: 'from western Greek, where X stood for ks; further back, disputed', ipa: ['ks', 'ɡz'], sound: 'a cluster: k and s', frequency: 0.15 },
  y: { name: 'wy', phoenician: P('𐤅', 'wāw', 'hook'), greek: G('Υ', 'upsilon'), note: 'taken into Latin in the 1st c. BC to spell Greek words', ipa: ['j', 'ɪ', 'aɪ'], sound: 'palatal approximant', frequency: 2.0 },
  z: { name: 'zed', phoenician: P('𐤆', 'zayin', 'weapon'), greek: G('Ζ', 'zeta'), note: 'dropped by Latin, taken back in the 1st c. BC for Greek words', ipa: ['z'], sound: 'voiced alveolar sibilant', frequency: 0.074 },
}

// 1 for e, the commonest, to 26 for z.
const ORDER = Object.keys(LETTERS).sort((a, b) => LETTERS[b].frequency - LETTERS[a].frequency)
export const frequencyRank = (ch: string) => ORDER.indexOf(ch.toLowerCase()) + 1

export const letter = (ch: string): Letter | null => LETTERS[ch.toLowerCase()] ?? null
export const ordinal = (ch: string) => ch.toLowerCase().charCodeAt(0) - 96
