# coin

A quiet editor for making words. You type; when the letters under the caret
spell a morpheme, a small card says what it is, where it comes from and what
could come next. The point is coining words, not checking them.

```
It is a chronoph▌
         ┌──────────────────────────────────────────────┐
         │ chron            o ph…                       │
         │ time                                         │
         │ Gk χρόνος chronos                            │
         │──────────────────────────────────────────────│
         │ [phage eat ⇥]  phile loving  phobia fear  …  │
         └──────────────────────────────────────────────┘
```

Lives at `/coin`. Everything for it is in this folder.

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

- **Writing first.** One column of text, no toolbar. The card is the only UI,
  and it appears only when the word under the caret has something to say.
- **Ambient, not modal.** Nothing to invoke. Tab takes a suggestion; esc puts
  the card away for that word.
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
rest is a morpheme **still being typed**, so the card offers what it could
become (`chronoph` → phage, phile, phobia…). After a finished root it offers
**endings** (`chron` → +ology, +ophobia…). A word that ends in a "head"
(-phage, -logy, -vore) reads as finished, and gets a **literal reading** from
its template: chron·o·phage ≈ *eater of time*.

Common words (*the*, *of*, *into*…) never show a card.

## Morphology to handle (some done, most not)

- Linking vowels: Greek -o-, Latin -i- ✓
- Assimilation of prefixes: in- → im-/il-/ir-, ad- → ac-/af-/ap-, con- →
  com-/col-/cor-, syn- → sym-/syl-, ex- → e-/ef-. Listed as spellings ✓;
  not yet *applied* when you accept a prefix before a root (in + possible →
  impossible).
- Greek a- vs an- before vowels; hyper/hypo eliding before vowels.
- Suffix chaining with spelling changes: -ible → -ibility, -ic → -ically,
  -y → -ies, final -e dropping (phage + -y → phagy).
- Word families: from a coinage, derive its siblings (chronophage →
  chronophagy, chronophagous, chronophagic).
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
- **Novelty check:** is this word already a word? A word list (e.g. SCOWL or
  ENABLE) shipped as a compact set or Bloom filter. Then a coinage can be
  marked as one.
- **Real etymologies for real words** (Wiktionary again), so existing words
  show their actual history rather than a construction reading.
- **Productivity / frequency** to order suggestions (currently a short
  hand-ranked list, `PRODUCTIVE`).

## Roadmap

**v0, this scaffold**
- Editor at `/coin`: textarea, caret-anchored card, localStorage.
- Engine with tests (`npm test`): parsing, linking vowels, completions,
  endings, literal readings, hybrids, homographs, Greek transliteration.

**v1, make coining good**
- Ledger of coinages: words in the document that aren't in a word list,
  with their literal readings, exportable as a glossary.
- Word families and suffix chaining with spelling rules.
- Prefix assimilation on accept.
- Meaning-first search: type `?fear time` and get chronophobia (reverse
  lookup over glosses).
- Purity mode: Greek only / Latin only / Germanic only.
- Unknown pieces shown as `?` (un·**happy**?) instead of no card.

**v2, the editor itself**
- Move from textarea to CodeMirror 6 for inline decorations: faint morpheme
  boundaries, coinages underlined, gloss on hover anywhere.
- Multiple documents, Markdown export.
- Mobile: the card as a strip above the keyboard.

**Later**
- Deeper roots: PIE (*ped-*, *dʰeh₁-*) to show that *foot* and *pedestrian*
  are cousins.
- More source languages: Old Norse, Arabic, Sanskrit, French proper.
- Optional LLM assist (off by default): "define this coinage", "give me a word
  for…", keeping the offline engine as the source of truth.

## Open questions

- Who is it for: writers naming things (fiction, products), word lovers, or
  students? It changes how much etymology to show by default.
- Keys: Tab / alt-↑↓ / esc is IDE-like. Is the card too eager for prose?
  A setting for "only show when I pause" might be kinder.
- Name: *coin* is a placeholder.
- Keep it on huse.dev, or give it its own home once it grows?

## Files

| File | What |
| --- | --- |
| `page.tsx` | the route |
| `editor.tsx` | textarea, caret tracking, keys, persistence |
| `gloss.tsx` | the card |
| `caret.ts` | where a character of a textarea is drawn |
| `coin.module.css` | styles |
| `lib/lexicon.ts` | the morphemes |
| `lib/analyze.ts` | parsing, completions, endings, readings |
| `lib/translit.ts` | Greek → Latin letters |
| `lib/analyze.test.ts` | tests: `npm test` |
