# coin

An editor for making words. You type below; the word under the caret is set
above, large, on paper. Under each part of it, a hairline in the colour of
its language, the word it came from and what that meant. Under that, one line
for what the whole word means, and a row of what it could become. The point
is coining words, not checking them.

```
   chronoph age                  ← typed in ink; the choice in pale ink
   ────────  ╌╌╌╌╌╌╌╌
   χρόνος    φαγεῖν
   time      eat

   eater of time  • new

   phage   phile    phobia   phot    phone   phyte
   eat     loving   fear     light   sound   plant
   ─────
 ──────────────────────────────────────────────────────────────
   it is a chronoph▌
```

Lives at `/coin`. Everything for it is in this folder.

## Design

One word, on paper, and nothing else until it's asked for.

- **The word.** Set in Noto Serif Display as large as the stage allows; a
  long word first narrows along the face's width axis and only then gets
  smaller, and the change is eased rather than jumped.
- **Its parts.** A hairline under each morpheme in its language's ink
  (Greek lapis, Latin vermilion, Old English verdigris, French violet), with
  the source word and a two- or three-word sense. Tap a part for a slip of
  paper with the rest: the language, the full gloss, its counterparts in
  other languages (≈), its contrary (↔) and real words built on it.
- **One line of meaning.** The literal reading of the word, or of the
  choice in view, and a red dot marked *new* when it is in no word list.
- **Up to six choices**, of four kinds: completions of the morpheme being
  typed (chronoph → phage), endings after a root or roots after a prefix
  (hyper → hyperphobia), the word's family by its ending (biology →
  biologist) and prefixes (possible → impossible). The one in view is shown
  in pale ink on the word itself; letters it would drop are struck through.
- **Realism over interface.** Paper grain and a lamp's falloff, letters that
  settle as ink does, a caret that rests before it blinks, an underline that
  slides to the choice in view. No header, no toolbar, no labels.
- **Short words still get something.** Common words (*the*, *of*, *and*)
  show their Old English or Old Norse source; a single letter shows its
  Phoenician and Greek ancestors and the name of the Phoenician letter.
- **Phones.** Always lower case; no spellcheck, autocorrect, autocapitalise
  or predictive text to flag a new word as an error; focused on arrival;
  laid out above the keyboard while it is up.
- Fonts are bundled (@fontsource): Noto Serif Display and EB Garamond, both
  with polytonic Greek; Noto Sans Phoenician for the letters' ancestors.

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

- **Writing first.** One column of text, no toolbar. Everything above it is a
  reading of the word under the caret.
- **Ambient, not modal.** Nothing to invoke. Tab (or a tap) takes a choice,
  and only adds the missing letters, so undo takes back just those; alt and
  an arrow moves between choices, as does pointing at one; esc puts them
  away until the word changes.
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
  orders prefixes, and lists kin on a part's card. It is generated from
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
- Editor at `/coin`: the text, the word and its parts, one line of meaning,
  up to six choices, a card per part on demand, localStorage.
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
- Mobile: the choices as a strip above the keyboard ✓

**Later**
- Deeper roots: PIE (*ped-*, *dʰeh₁-*) to show that *foot* and *pedestrian*
  are cousins.
- More source languages: Old Norse, Arabic, Sanskrit, French proper.
- Optional LLM assist (off by default): "define this coinage", "give me a word
  for…", keeping the offline engine as the source of truth.

## Open questions

- Who is it for: writers naming things (fiction, products), word lovers, or
  students? It changes how much etymology to show by default.
- Keys: Tab / alt-arrows / esc is IDE-like. Are the choices too eager for prose?
  A setting for "only show when I pause" might be kinder.
- Name: *coin* is a placeholder.
- Keep it on huse.dev, or give it its own home once it grows?

## Files

| File | What |
| --- | --- |
| `page.tsx` | the route |
| `editor.tsx` | state, caret, keys, focus, lower case, persistence, phone keyboard |
| `word.tsx` | the word: fit, parts, the choice in view, the card for a part |
| `choices.tsx` | the row of choices |
| `manuscript.tsx` | the textarea, with the current word marked beneath it |
| `use-attested.ts` | loads the word list once |
| `coin.module.css` | styles |
| `lib/lexicon.ts` | the morphemes |
| `lib/analyze.ts` | parsing, completions, endings, readings |
| `lib/suggest.ts` | the four kinds of choice, each worked out in full |
| `lib/derive.ts` | word families by ending; prefix assimilation |
| `lib/associate.ts` | counterparts and contraries |
| `lib/attested.ts` | the word list: lookup, inflections, neighbours, anagrams, kin |
| `lib/function-words.ts` | etymologies of the commonest words |
| `lib/letters.ts` | the alphabet's history |
| `lib/present.ts` | short senses, abbreviations, part of speech |
| `lib/translit.ts`, `lib/align.ts` | Greek → Latin letters, and which source letters each English letter came from (tested, not shown at present) |
| `../../scripts/coin-attested.ts` | builds `public/coin/attested.json` |
| `lib/*.test.ts` | tests: `npm test` |
