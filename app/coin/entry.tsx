'use client'

import { Fragment } from 'react'
import type { Analysis, Option } from './lib/analyze'
import { abbr, notes, partOfSpeech, roman, sense } from './lib/present'
import styles from './coin.module.css'

// The word written up as a historical dictionary would: headword, part of
// speech, etymology in brackets, a literal reading, and remarks footnoted
// with the old reference marks.

const MARKS = ['*', '†', '‡', '§', '‖', '¶']

type EntryProps = { word: string; analysis: Analysis | null; quiet: boolean }

export function Entry({ word, analysis, quiet }: EntryProps) {
  const head = word.toLowerCase()

  if (quiet || !analysis) {
    return (
      <div className={styles.entry}>
        <p className={styles.headword}>
          <b>{head}</b>
          {quiet && (
            <>
              , <i>function word</i>
            </>
          )}
        </p>
        <p className={styles.etym}>
          {quiet
            ? 'Passed over: too common to repay reading.'
            : '[No classical morphemes recognized. Unanalysed.]'}
        </p>
      </div>
    )
  }

  const pos = partOfSpeech(analysis)
  const remarks = notes(analysis)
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

type AltProps = { options: Option[]; selected: number; onChoose: (index: number) => void }

export function Alternatives({ options, selected, onChoose }: AltProps) {
  if (options.length === 0) return null
  return (
    <div className={styles.alts}>
      <p className={styles.altsHead}>
        Alternatives <span>{roman(options.length).toLowerCase()}</span>
      </p>
      <ol>
        {options.map((o, i) => (
          <li
            key={o.morpheme.id + o.label}
            aria-selected={i === selected}
            data-origin={o.morpheme.origin}
            // mousedown, not click: keep the caret in the manuscript
            onMouseDown={(e) => {
              e.preventDefault()
              onChoose(i)
            }}
          >
            <span className={styles.altNum}>{roman(i + 1).toLowerCase()}.</span>
            <span className={styles.altForm}>
              {o.kind === 'complete' ? (
                <>
                  <span className={styles.typed}>{o.label.slice(0, o.replace)}</span>
                  {o.label.slice(o.replace)}
                </>
              ) : (
                o.label
              )}
            </span>
            <span className={styles.altSense}>‘{sense(o.morpheme)}’</span>
            <span className={styles.altSource}>
              <span className={styles.abbr}>{abbr(o.morpheme.origin)}</span> {o.morpheme.source}
            </span>
          </li>
        ))}
      </ol>
      <p className={styles.keys}>
        <kbd>tab</kbd> accept <kbd>alt ↑↓</kbd> choose <kbd>esc</kbd> dismiss
      </p>
    </div>
  )
}
