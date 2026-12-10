# coin

An editor for making words. You type below; the word under the caret is set
above, enormous, as a type specimen under study: every letter numbered and
standing on the face's own metric lines, each over the Greek or Latin letter
it came from, bracketed into morphemes with their sources and senses. Beneath
it the word is written up as a historical dictionary would, and the
alternatives for what it could become are listed in order. The point is
coining words, not checking them.

```
 § i                                                            ● DRAFTING
   01  02  03  04  05  06  07  08  09  10  11
 ascender ·······································································
 x-height - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
   c h r o n o p h ┊a g e┊                 ← typed in ink, the suggestion
 baseline ──────────────────────────────── in outline in its language's ink
   χ   ρ ό ν     φ  α γ εῖ
  └───────────┘ └╌╌╌╌╌╌╌╌╌╌╌┘
  Gr. χρόνος     Gr. φαγεῖν
  ‘time’         ‘eat’?
 ─────────────────────────────────────────────────────────────────────────────
  chronoph— IN DRAFT                         ALTERNATIVES                  vi
  [‹ Gr. χρόνος ‘time’ + -o- + ph…]          ☞ i.  phage  ‘eat’     Gr. φαγεῖν
  Cf. chronology, synchronous                  ii. phile  ‘loving’  Gr. φίλος
 ═════════════════════════════════════════════════════════════════════════════
  MANUSCRIPT   It is a chronoph▌
 ─────────────────────────────────────────────────────────────────────────────
  (h) U+0068 LATIN SMALL LETTER H   ▁▃▁▂▁▇▁  Δ 112 ms   12:04:31.208 + h  chron·o·ph…
```

Lives at `/coin`. Everything for it is in this folder.

## Design

Maximal attention on a minimal object: one word, one letter at a time.

- **The specimen.** The word is set in Noto Serif Display as large as the
  stage allows; a long word first narrows along the face's width axis and
  only then gets smaller. Ascender, cap height, x-height, baseline and
  descender are measured from the font and ruled across the stage.
- **Every keystroke is an event.** Letters ink in (blur to sharp, light to
  regular weight); an accepted suggestion inks in letter by letter; brackets
  draw themselves; finishing a word strikes a rubber stamp with the time.
  The apparatus at the foot shows the character at the caret under a loupe
  with its Unicode name, the rhythm of the last keystrokes, and a
  millisecond log of what each one did to the reading.
- **Scholarly apparatus.** Small caps abbreviations (Gr., L., OE., F.),
  the etymology in brackets with ‹, *Lit.* readings, *Cf.* attested words
  from the same parts, remarks footnoted with * † ‡ §, a manicule ☞ on the
  chosen alternative, roman numerals for sections and counts.
- **Rubrication.** Paper and iron-gall ink, with the source languages
  coloured as manuscripts coloured their initials: Greek lapis, Latin
  vermilion, Old English verdigris, French violet.
- **Short words get more, not less.** Beside a word short enough to leave
  room, a card (*Littera*) studies the letter at the caret: its Phoenician
  ancestor, the Greek letter it became, the Latin, its sounds, how common it
  is in English and where it falls in the word. Common words (*the*, *of*,
  *and*) get their Old English or Old Norse etymology instead of silence, and
  a single letter is entered as the nth letter of the alphabet.
- Fonts are bundled (@fontsource): Noto Serif Display, EB Garamond, IBM Plex
  Mono, all three with polytonic Greek; Noto Sans Phoenician for the
  letters' ancestors.

### The reading, in three columns

- **The entry.** Headword, part of speech, and a verdict: *Attested* with its
  SCOWL size class (●●●● core … ●○○○ rare), or *✦ Neologism* if it is in no
  list. Then the etymology, the literal reading, *Cf.* words, and for each
  part its **counterparts** in other languages (≈: Gr. χρόνος ≈ L. *tempus*)
  and **contraries** (↔: *hyper-* ↔ *hypo-*, *bio-* ↔ *necr-*).
- **Alternatives**, in four kinds, each worked out in full on a second line:
  the word it makes, parsed (chron·o·phag·y), how that reads (*the eating of
  time*), whether it is a word already and how common, and real words with
  the same part.
  - *Completions*: the morpheme being typed (chronoph → phage, phile…).
  - *Continuations*: endings after a root, roots after a prefix
    (hyper → hyper·phobia, hyper·graph).
  - *Derivatives*: the word's family by its ending (chronophage →
    chronophagy, chronophagous, chronophagic; biology → biologist,
    biological). The letters it would drop are struck through in red on the
    specimen.
  - *Prefixes*: real prefixed words first (possible → *im*possible,
    patient → *out*patient), assimilated as English spells them (in- → im-
    before p).
- **Attestation.** Real words around the one being made: those beginning
  with the letters typed (inflections folded in), kin built on the same
  morphemes, neighbours one letter away, and anagrams. Click one to put it
  in place of the word.

## Does this exist?

Partly. Nothing found combines a plain writing surface with morphology that
shows up on its own while you type and helps you coin new words. The parts
exist separately:

- **Analyzers** split *existing* words into prefix, root and suffix, some as
  you type: [utils.com Morpheme Analyzer](https://morpheme-analyzer.utils.com/),
  [Utilvexa Latin & Greek Root Finder](https://www.utilvexa.com/tools/latin-greek-root-finder/),
  [Albert.io roots explorer](https://www.albert.io/blog/greek-latin-roots/),
  [Word.Studio etymology explorer](https://word.studio/tool/etymology-explorer/).
  They're lookup tools rather than places to write.
- **EtymoRead** ([dictations.org](https://dictations.org/tools/etymoread))
  highlights roots on web pages and PDFs for reading. It reads; it doesn't
  help you write.
- **Coining tools**: *Nehovah*, a 2014 research system
  ([paper](https://kt.ijs.si/senja_pollak/CC_resources/corpus/Proc_folders/2014/2014_22.txt)),
  blends glossed Greek and Latin morphemes into neologisms; it's a generator
  rather than an editor. Conlang tools like [Vulgarlang](https://www.vulgarlang.com/custom-vocabulary/)
  and the Obsidian plugin [Made Up Words](https://community.obsidian.md/plugins/made-up-words)
  apply affix rules to *invented* languages, not English's classical stock.
- **Study apps** (roots and affixes flashcards, combining-forms dictionaries)
  teach the same material in a different form.

So the opening is the combination: a writing surface + a morpheme lexicon +
coining help, all quiet until it's useful.

## Principles

- **Writing first.** One column of manuscript, no toolbar. Everything above it
  is a reading of the word under the caret.
- **Ambient, not modal.** Nothing to invoke. Tab takes a suggestion (and
  only adds the missing letters, so undo takes back just those); alt-↑↓
  chooses; esc puts the suggestions away for that word.
- **Honest.** Show ambiguity (*ped*: Greek child or Latin foot), mark hybrids,
  and say "literally" rather than pretend a composed gloss is a definition.
  A parse is a *construction reading*, not an etymology: *theory* parses as
  god·or·y, which is wrong (it's θεωρία, viewing). For coined words a
  construction reading is the right tool; for existing words it should defer
  to real etymology data (see roadmap).
- **Local.** Text stays in the browser (localStorage). No account, no server.

## How it reads a word

A word is parsed as `prefix* (root link?)+ suffix*` over a lexicon of
morphemes. It's a cheapest-path search over the letters (`lib/analyze.ts`):

- every morpheme costs 1, so fewer, longer pieces win;
- one- and two-letter forms cost a little more (they match by accident);
- switching source language mid-word costs a little (it breaks ties, it
  doesn't forbid: *television* is real);
- **linking vowels** are found, not stored: chron·**o**·logy, carn·**i**·vore.
  When you accept an ending the editor adds the right one (Greek *-o-*,
  Latin *-i-*).

If the whole word doesn't parse, the longest parsable start is kept and the
rest is a morpheme **still being typed**, so the editor offers what it could
become (`chronoph` → phage, phile, phobia…). After a finished root it offers
**endings** (`chron` → +ology, +ophobia…). A word that ends in a "head"
(-phage, -logy, -vore) reads as finished, and gets a **literal reading** from
its template: chron·o·phage ≈ *eater of time*.

Common words (*the*, *of*, *into*…) are not parsed into morphemes; they are
looked up in a short list of Old English, Old Norse and Middle English
etymologies (`lib/function-words.ts`).

## Morphology to handle (some done, most not)

- Linking vowels: Greek -o-, Latin -i- ✓
- Assimilation of prefixes: in- → im-/il-/ir-, ad- → ac-/af-/ap-, con- →
  com-/col-/cor-, syn- → sym-/syl-, ex- → e-/ef-. Listed as spellings ✓,
  and applied when a prefix is offered (in + possible → impossible) ✓
- Greek a- vs an- before vowels ✓; hyper/hypo eliding before vowels.
- Suffix chaining with spelling changes: -ible → -ibility, -ic → -ically ✓
  for the families in `lib/derive.ts`; -y → -ies not yet.
- Word families: from a coinage, derive its siblings (chronophage →
  chronophagy, chronophagous, chronophagic) ✓
- Right-headedness of classical compounds (the last root is what the thing
  *is*), which is what makes literal readings work.
- Stress: Greek-derived words mostly stress the antepenult
  (chro-NO-pha-gy); worth showing for pronunciation.

## Data

- **Now:** ~260 hand-curated morphemes in `lib/lexicon.ts`. Greek, Latin,
  Old English, a little French. One line each, checkable by eye.
- **Next:** generate a much larger lexicon from Wiktionary via
  [wiktextract / kaikki.org](https://github.com/tatuylonen/wiktextract)
  (JSON Lines; prefix, suffix and combining-form entries, with etymology
  templates naming source languages). Wiktionary is CC BY-SA, so the derived
  data needs attribution and the same license.
- **Real words:** 74,238 English words from
  [SCOWL](http://wordlist.aspell.net/) by size class, with, for each
  morpheme, real words built on it (`public/coin/attested.json`, about
  250 KB gzipped, fetched once). This is what tells a coinage from a word,
  orders prefixes, and fills the Attestation column. It is generated from
  the `wordlist-english` package; after changing the lexicon, run
  `npm run coin:attested`. SCOWL's copyright and licence notice ships beside
  it as `public/coin/SCOWL.txt`.
- **Real etymologies for real words** (Wiktionary again), so existing words
  show their actual history rather than a construction reading.
- **Productivity / frequency** to order suggestions: SCOWL size classes now
  order prefixes and word lists; endings still use a short hand-ranked list,
  `PRODUCTIVE`.

## Roadmap

**v0, this scaffold**
- Editor at `/coin`: manuscript, specimen stage, dictionary entry,
  alternatives, keystroke apparatus, localStorage.
- Engine with tests (`npm test`): parsing, linking vowels, completions,
  endings, literal readings, hybrids, homographs, Greek transliteration.

**v1, make coining good**
- Ledger of coinages: words in the document that aren't in a word list,
  with their literal readings, exportable as a glossary.
- Word families and suffix chaining with spelling rules ✓ (first pass).
- Prefix assimilation on accept ✓
- Meaning-first search: type `?fear time` and get chronophobia (reverse
  lookup over glosses).
- Purity mode: Greek only / Latin only / Germanic only.
- Unknown pieces shown as `?` (un·**happy**?) instead of "unanalysed".

**v2, the editor itself**
- Move from textarea to CodeMirror 6 for inline decorations: faint morpheme
  boundaries, coinages underlined, gloss on hover anywhere.
- Multiple documents, Markdown export.
- Mobile: the alternatives as a strip above the keyboard.

**Later**
- Deeper roots: PIE (*ped-*, *dʰeh₁-*) to show that *foot* and *pedestrian*
  are cousins.
- More source languages: Old Norse, Arabic, Sanskrit, French proper.
- Optional LLM assist (off by default): "define this coinage", "give me a word
  for…", keeping the offline engine as the source of truth.

## Open questions

- Who is it for: writers naming things (fiction, products), word lovers, or
  students? It changes how much etymology to show by default.
- Keys: Tab / alt-↑↓ / esc is IDE-like. Are the suggestions too eager for prose?
  A setting for "only show when I pause" might be kinder.
- Name: *coin* is a placeholder.
- Keep it on huse.dev, or give it its own home once it grows?

## Files

| File | What |
| --- | --- |
| `page.tsx` | the route |
| `editor.tsx` | state, caret tracking, keys, keystroke log, persistence, layout |
| `specimen.tsx` | the word as a type specimen: fit, metric lines, brackets, labels |
| `entry.tsx` | the dictionary entry and the alternatives |
| `attestation.tsx` | real words: beginning with the letters, kin, neighbours, anagrams |
| `littera.tsx` | the letter card: Phoenician, Greek, Latin, sound, frequency |
| `use-attested.ts` | loads the word list once |
| `manuscript.tsx` | the textarea, with the current word marked beneath it |
| `apparatus.tsx` | loupe, keystroke rhythm and log |
| `coin.module.css` | styles |
| `lib/lexicon.ts` | the morphemes |
| `lib/analyze.ts` | parsing, completions, endings, readings |
| `lib/translit.ts` | Greek → Latin letters, pair by pair |
| `lib/align.ts` | which source letters each English letter came from |
| `lib/present.ts` | abbreviations, part of speech, remarks, roman numerals, character names |
| `lib/suggest.ts` | the four kinds of alternative, each worked out in full |
| `lib/derive.ts` | word families by ending; prefix assimilation |
| `lib/associate.ts` | counterparts and contraries |
| `lib/attested.ts` | the word list: lookup, inflections, neighbours, anagrams, kin |
| `lib/letters.ts` | the alphabet's history, sounds and frequencies |
| `lib/function-words.ts` | etymologies of the commonest words |
| `../../scripts/coin-attested.ts` | builds `public/coin/attested.json` |
| `lib/*.test.ts` | tests: `npm test` |
