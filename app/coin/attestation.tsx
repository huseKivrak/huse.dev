'use client'

import { Fragment } from 'react'
import type { Analysis } from './lib/analyze'
import type { Attested } from './lib/attested'
import { abbr, sense } from './lib/present'
import { Band } from './entry'
import styles from './coin.module.css'

// The witnesses: real words around the one being made. Those that begin
// with the letters typed, those built on the same parts, those one letter
// away, and those made of the same letters.

type Props = {
  word: string
  analysis: Analysis | null
  attested: Attested | null
  onReplace: (word: string) => void
}

function Words({ words, typed, onReplace }: { words: string[]; typed?: string; onReplace: Props['onReplace'] }) {
  return (
    <span className={styles.words}>
      {words.map((w, i) => (
        <Fragment key={w}>
          {i > 0 && ' '}
          {/* The comma kept with its word, so no line begins with one. */}
          <span className={styles.wordItem}>
            <button
              type="button"
              tabIndex={-1}
              onMouseDown={(e) => {
                e.preventDefault()
                onReplace(w)
              }}
            >
              {typed && w.startsWith(typed) ? (
                <>
                  <span className={styles.typed}>{typed}</span>
                  {w.slice(typed.length)}
                </>
              ) : (
                w
              )}
            </button>
            {i < words.length - 1 && ','}
          </span>
        </Fragment>
      ))}
    </span>
  )
}

export function Attestation({ word, analysis, attested, onReplace }: Props) {
  const w = word.toLowerCase()
  if (!attested) {
    return (
      <div className={styles.witness}>
        <p className={styles.altsHead}>Attestation</p>
        <p className={styles.quiet}>Consulting the word list…</p>
      </div>
    )
  }
  const beginning = attested.startingWith(w, 8)
  const parts = (analysis?.pieces ?? []).flatMap((p) => (p.morpheme && !p.morpheme.id.startsWith('fw:') ? [p.morpheme] : []))
  const front = parts.filter((m) => m.role !== 'suffix')
  // Kin not already listed under Beginning.
  const shown = new Set(beginning)
  const kin = (front.length ? front : parts)
    .slice(0, 3)
    .map((m) => ({ m, words: attested.kin(m, 30, w).filter((k) => !shown.has(k)).slice(0, 8) }))
  const near = w.length <= 7 ? attested.neighbours(w, 14) : []
  const anagrams = w.length >= 3 ? attested.anagrams(w, 8) : []

  return (
    <div className={styles.witness}>
      <p className={styles.altsHead}>
        Attestation <span>{attested.size.toLocaleString('en')} words</span>
      </p>

      {beginning.length > 0 && (
        <section>
          <h3>
            Beginning ‹{w}›
          </h3>
          <ol className={styles.beginning}>
            {beginning.map((b) => (
              <li
                key={b}
                onMouseDown={(e) => {
                  e.preventDefault()
                  onReplace(b)
                }}
              >
                <span>
                  <span className={styles.typed}>{w}</span>
                  {b.slice(w.length)}
                </span>
                <Band tier={attested.tier(b)} />
              </li>
            ))}
          </ol>
        </section>
      )}

      {kin.map(({ m, words }) =>
        words.length ? (
          <section key={m.id} data-origin={m.origin}>
            <h3>
              Kin of <span className={styles.abbr}>{abbr(m.origin)}</span>{' '}
              <span className={styles.etymSource}>{m.source}</span> ‘{sense(m)}’
            </h3>
            <Words words={words} onReplace={onReplace} />
          </section>
        ) : null,
      )}

      {near.length > 0 && (
        <section>
          <h3>Neighbours, one letter away</h3>
          <Words words={near} onReplace={onReplace} />
        </section>
      )}

      {anagrams.length > 0 && (
        <section>
          <h3>Anagrams</h3>
          <Words words={anagrams} onReplace={onReplace} />
        </section>
      )}
    </div>
  )
}

// Shown before there is a word: the abbreviations the page uses.
export function Abbreviations() {
  const list: [string, string][] = [
    ['Gr.', 'Ancient Greek'],
    ['L.', 'Latin'],
    ['OE.', 'Old English'],
    ['ON.', 'Old Norse'],
    ['ME.', 'Middle English'],
    ['F.', 'French'],
    ['Phoen.', 'Phoenician'],
    ['n.', 'noun'],
    ['adj.', 'adjective'],
    ['v.', 'verb'],
    ['adv.', 'adverb'],
    ['comb. form', 'combining form'],
    ['Lit.', 'literally'],
    ['cf.', 'compare'],
  ]
  return (
    <div className={styles.signs}>
      <p className={styles.altsHead}>Abbreviations</p>
      <dl>
        {list.map(([a, meaning]) => (
          <Fragment key={a}>
            <dt className={styles.abbrTerm}>{a}</dt>
            <dd>{meaning}</dd>
          </Fragment>
        ))}
      </dl>
    </div>
  )
}
