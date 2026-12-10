'use client'

import { useLayoutEffect, useRef } from 'react'
import type { Analysis } from './lib/analyze'
import { ORIGINS, type Morpheme } from './lib/lexicon'
import { translit } from './lib/translit'
import styles from './coin.module.css'

type Props = {
  analysis: Analysis
  anchor: { x: number; y: number; lineHeight: number }
  selected: number
  onChoose: (index: number) => void
}

const GAP = 8
const MARGIN = 12

function Source({ m }: { m: Morpheme }) {
  return (
    <span className={styles.source}>
      {ORIGINS[m.origin].short} {m.source}
      {m.origin === 'grc' && <span className={styles.translit}> {translit(m.source)}</span>}
    </span>
  )
}

// The quiet card under the word being typed: the word as interlinear gloss
// (each piece over its meaning and source), then what could come next.
export default function Gloss({ analysis, anchor, selected, onChoose }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  // Below the line by default; above it if there's no room. Kept on screen.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const { width, height } = el.getBoundingClientRect()
    const left = Math.max(MARGIN, Math.min(anchor.x, innerWidth - width - MARGIN))
    let top = anchor.y + anchor.lineHeight + GAP
    if (top + height > innerHeight - MARGIN) top = anchor.y - height - GAP
    el.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`
  })

  const { pieces, pending, options, literal, hybrid } = analysis

  return (
    <div ref={ref} className={styles.gloss} aria-hidden>
      {(pieces.length > 0 || pending) && (
        <div className={styles.pieces}>
          {pieces.map((p, i) =>
            p.morpheme ? (
              <span key={i} className={styles.piece} data-origin={p.morpheme.origin}>
                <span className={styles.form}>{p.text}</span>
                <span className={styles.meaning}>{p.morpheme.gloss}</span>
                <Source m={p.morpheme} />
                {p.alts.map((alt) => (
                  <span key={alt.id} className={styles.alt}>
                    or {alt.gloss} <Source m={alt} />
                  </span>
                ))}
              </span>
            ) : (
              <span key={i} className={styles.link} title="linking vowel">
                {p.text}
              </span>
            ),
          )}
          {pending && <span className={styles.pending}>{pending}…</span>}
        </div>
      )}

      {(literal || hybrid) && (
        <p className={styles.note}>
          {literal && <>≈ {literal}</>}
          {literal && hybrid && ' · '}
          {hybrid && 'Greek–Latin hybrid'}
        </p>
      )}

      {options.length > 0 && (
        <ul className={styles.options}>
          {options.map((o, i) => (
            <li
              key={o.morpheme.id}
              data-origin={o.morpheme.origin}
              aria-selected={i === selected}
              // mousedown, not click: keep the caret in the textarea
              onMouseDown={(e) => {
                e.preventDefault()
                onChoose(i)
              }}
            >
              <span className={styles.form}>
                {o.kind === 'complete' ? (
                  <>
                    <span className={styles.typed}>{o.label.slice(0, o.replace)}</span>
                    {o.label.slice(o.replace)}
                  </>
                ) : (
                  o.label
                )}
              </span>
              <span className={styles.meaning}>{o.morpheme.gloss}</span>
              {i === selected && <kbd>tab</kbd>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
