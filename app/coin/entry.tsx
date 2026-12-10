'use client'

import { Fragment, useEffect, useRef } from 'react'
import type { Analysis } from './lib/analyze'
import { counterparts, contraries } from './lib/associate'
import { band, type Attested } from './lib/attested'
import { FUNCTION_WORDS } from './lib/function-words'
import { letter } from './lib/letters'
import type { Morpheme } from './lib/lexicon'
import { abbr, cite, notes, ordinal, partOfSpeech, roman, sense } from './lib/present'
import type { Section, Suggestion } from './lib/suggest'
import styles from './coin.module.css'

// The word written up as a historical dictionary would: headword, part of
// speech, whether it is a word yet, etymology in brackets, a literal
// reading, its counterparts and contraries, and remarks footnoted with the
// old reference marks.

const MARKS = ['*', '†', '‡', '§', '‖', '¶']

// How common a word is, as a row of four marks; a coinage is starred.
export function Band({ tier }: { tier: number | null | undefined }) {
  if (tier === undefined) return null
  if (tier === null)
    return (
      <span className={styles.band} data-band="new" title="not in the word list: a coinage">
        ✦ new
      </span>
    )
  const b = band(tier)
  const filled = { core: 4, common: 3, uncommon: 2, rare: 1 }[b]
  return (
    <span className={styles.band} data-band={b} title={`SCOWL size ${tier}`}>
      <span aria-hidden>{'●'.repeat(filled) + '○'.repeat(4 - filled)}</span> {b}
    </span>
  )
}

function Verdict({ word, attested }: { word: string; attested: Attested | null }) {
  if (!attested) return <p className={styles.verdict}>Consulting the word list…</p>
  const tier = attested.tier(word)
  const total = attested.size.toLocaleString('en')
  return tier === null ? (
    <p className={styles.verdict} data-new>
      <b>✦ Neologism.</b> Not among the {total} words of the list.
    </p>
  ) : (
    <p className={styles.verdict}>
      <Band tier={tier} /> <b>Attested.</b> SCOWL size {tier} of 60.
    </p>
  )
}

function Cited({ m }: { m: Morpheme }) {
  return (
    <span className={styles.cited} data-origin={m.origin}>
      <span className={styles.abbr}>{abbr(m.origin)}</span> <span className={styles.etymSource}>{m.source}</span>{' '}
      <span className={styles.citedForm}>{cite(m)}</span> ‘{sense(m)}’
    </span>
  )
}

// For each part: what means the same elsewhere (≈), and the opposite (↔).
function Relations({ analysis }: { analysis: Analysis }) {
  const rows = analysis.pieces
    .flatMap((p) => (p.morpheme && p.morpheme.role !== 'suffix' ? [p.morpheme] : []))
    .map((m) => ({ m, same: counterparts(m).slice(0, 3), opposite: contraries(m).slice(0, 2) }))
    .filter((r) => r.same.length || r.opposite.length)
  if (rows.length === 0) return null
  return (
    <dl className={styles.relations}>
      {rows.map(({ m, same, opposite }) => (
        <Fragment key={m.id}>
          <dt data-origin={m.origin}>{m.source}</dt>
          <dd>
            {same.map((o) => (
              <span key={o.id} className={styles.relation}>
                <i>≈</i> <Cited m={o} />
              </span>
            ))}
            {opposite.map((o) => (
              <span key={o.id} className={styles.relation}>
                <i>↔</i> <Cited m={o} />
              </span>
            ))}
          </dd>
        </Fragment>
      ))}
    </dl>
  )
}

type EntryProps = { word: string; analysis: Analysis | null; quiet: boolean; attested: Attested | null }

export function Entry({ word, analysis, quiet, attested }: EntryProps) {
  const head = word.toLowerCase()
  const fw = FUNCTION_WORDS.get(head)
  const single = head.length === 1 ? letter(head) : null

  if (fw) {
    return (
      <div className={styles.entry}>
        <p className={styles.headword}>
          <b>{head}</b>, <i>{fw.pos}</i>
        </p>
        <Verdict word={head} attested={attested} />
        <p className={styles.etym}>
          [‹{' '}
          <span data-origin={fw.lang === 'ON.' ? 'non' : fw.lang === 'ME.' ? 'enm' : 'ang'}>
            <span className={styles.abbr}>{fw.lang}</span> <span className={styles.etymSource}>{fw.source}</span>
          </span>
          {fw.note && <> {fw.note}</>}]
        </p>
        <p className={styles.literal}>A word of the oldest stock: too common to coin from, too old to explain.</p>
      </div>
    )
  }

  if (single) {
    const n = ordinal(head.charCodeAt(0) - 96)
    return (
      <div className={styles.entry}>
        <p className={styles.headword}>
          <b>{head}</b>, <i>n.</i>
        </p>
        <p className={styles.etym}>
          The {n} letter of the alphabet, called <i>{single.name}</i>.{' '}
          {single.phoenician && (
            <>
              [‹ <span className={styles.abbr}>Gr.</span> {single.greek?.glyph} {single.greek?.name} ‹{' '}
              <span className={styles.abbr}>Phoen.</span> {single.phoenician.name} ‘{single.phoenician.meaning}’]
            </>
          )}
        </p>
        {single.note && <p className={styles.literal}>{single.note[0].toUpperCase() + single.note.slice(1)}.</p>}
      </div>
    )
  }

  if (quiet || !analysis) {
    return (
      <div className={styles.entry}>
        <p className={styles.headword}>
          <b>{head}</b>
        </p>
        <Verdict word={head} attested={attested} />
        <p className={styles.etym}>[No classical morphemes recognized. Unanalysed.]</p>
      </div>
    )
  }

  const pos = partOfSpeech(analysis)
  const remarks = notes(analysis)
  // "cat" is a word of its own, not κατά: say so rather than imply it.
  const onlyPrefix = !analysis.pending && analysis.pieces.every((p) => p.morpheme?.role === 'prefix')
  if (onlyPrefix && attested?.tier(head) != null) {
    remarks.unshift(`‹${head.toLowerCase()}› is also a word in its own right, with a history of its own; read here only as the prefix.`)
  }
  // Attested words built on the same parts, a couple for each.
  const cf = [
    ...new Set(
      analysis.pieces.flatMap((p) => p.morpheme?.examples.filter((x) => x !== head).slice(0, 2) ?? []),
    ),
  ]
  return (
    <div className={styles.entry}>
      <p className={styles.headword}>
        <b>
          {head}
          {analysis.pending && '—'}
        </b>
        {pos && (
          <>
            , <i>{pos}</i>
          </>
        )}
        {analysis.pending && <span className={styles.draft}>in draft</span>}
      </p>
      {!analysis.pending && <Verdict word={head} attested={attested} />}
      <p className={styles.etym}>
        [‹{' '}
        {analysis.pieces.map((p, i) => (
          <Fragment key={i}>
            {i > 0 && ' + '}
            {p.morpheme ? (
              <span data-origin={p.morpheme.origin}>
                <span className={styles.abbr}>{abbr(p.morpheme.origin)}</span>{' '}
                <span className={styles.etymSource}>{p.morpheme.source}</span> ‘{sense(p.morpheme)}’
              </span>
            ) : (
              <span className={styles.etymLink}>-{p.text}-</span>
            )}
          </Fragment>
        ))}
        {analysis.pending && (
          <>
            {analysis.pieces.length > 0 && ' + '}
            <span className={styles.etymLink}>{analysis.pending}…</span>
          </>
        )}
        ]
      </p>
      {analysis.literal && (
        <p className={styles.literal}>
          <span className={styles.abbr}>Lit.</span> ‘{analysis.literal}’
        </p>
      )}
      {cf.length > 0 && (
        <p className={styles.cf}>
          <span className={styles.abbr}>Cf.</span> {cf.join(', ')}
        </p>
      )}
      <Relations analysis={analysis} />
      {remarks.length > 0 && (
        <ol className={styles.remarks}>
          {remarks.map((r, i) => (
            <li key={r} data-mark={MARKS[i % MARKS.length]}>
              {r}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

// The suggestion as it reads in the list: what is typed faded, what would
// be added in full; a derivative by its new ending, a prefix with its hyphen.
function Form({ s, typed }: { s: Suggestion; typed: string }) {
  if (s.kind === 'complete') {
    return (
      <>
        <span className={styles.typed}>{s.label.slice(0, s.replace)}</span>
        {s.label.slice(s.replace)}
      </>
    )
  }
  if (s.kind === 'next') return <>+{s.insert}</>
  if (s.kind === 'prefix') return <>{s.insert}-</>
  const kept = typed.toLowerCase().slice(0, typed.length - s.replace)
  return (
    <>
      <span className={styles.typed}>{kept.length > 5 ? '…' + kept.slice(-3) : kept}</span>
      {s.insert}
    </>
  )
}

type SuggestionsProps = {
  word: string
  sections: Section[]
  selected: number
  onChoose: (index: number) => void
}

export function Suggestions({ word, sections, selected, onChoose }: SuggestionsProps) {
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [selected])
  const total = sections.reduce((n, s) => n + s.items.length, 0)
  if (total === 0) return null
  let n = 0
  return (
    <div className={styles.alts} ref={list}>
      <p className={styles.altsHead}>
        Alternatives <span>{roman(total).toLowerCase()}</span>
      </p>
      {sections.map((section) => (
        <section key={section.kind} className={styles.altsSection}>
          <h3>{section.title}</h3>
          <ol>
            {section.items.map((s) => {
              const i = n++
              return (
                <li
                  key={s.kind + s.morpheme.id + s.label}
                  aria-selected={i === selected}
                  data-origin={s.morpheme.origin}
                  // mousedown, not click: keep the caret in the manuscript
                  onMouseDown={(e) => {
                    e.preventDefault()
                    onChoose(i)
                  }}
                >
                  <span className={styles.altNum}>{roman(i + 1).toLowerCase()}.</span>
                  <span className={styles.altForm}>
                    <Form s={s} typed={word} />
                  </span>
                  <span className={styles.altSense}>
                    {s.pos ? <i>{s.pos}</i> : <>‘{sense(s.morpheme)}’</>}
                  </span>
                  <span className={styles.altSource}>
                    <span className={styles.abbr}>{abbr(s.morpheme.origin)}</span> {s.morpheme.source}
                  </span>
                  <span className={styles.altResult}>
                    <span className={styles.arrow}>→</span> <b>{s.parse}</b>
                    {s.reading && <i> ‘{s.reading}’</i>} <Band tier={s.tier} />
                    {s.examples.length > 0 && (
                      <span className={styles.altCf}>
                        {' '}
                        · <span className={styles.abbr}>cf.</span> {s.examples.join(', ')}
                      </span>
                    )}
                  </span>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
      <p className={styles.keys}>
        <kbd>tab</kbd> accept <kbd>alt ↑↓</kbd> choose <kbd>esc</kbd> dismiss
      </p>
    </div>
  )
}

// Shown when there is nothing to suggest: the signs this page uses.
export function Signs() {
  const signs: [string, string][] = [
    ['‹', 'derived from'],
    ['≈', 'counterpart: the same sense in another tongue'],
    ['↔', 'contrary'],
    ['✦', 'neologism: in no word list'],
    ['●●●●', 'core vocabulary … ●○○○ rare'],
    ['☞', 'the alternative Tab will take'],
    ['·', 'a boundary between parts'],
    ['?', 'a reading still in doubt'],
  ]
  return (
    <div className={styles.signs}>
      <p className={styles.altsHead}>Explanation of signs</p>
      <dl>
        {signs.map(([sign, meaning]) => (
          <Fragment key={sign}>
            <dt>{sign}</dt>
            <dd>{meaning}</dd>
          </Fragment>
        ))}
      </dl>
    </div>
  )
}
