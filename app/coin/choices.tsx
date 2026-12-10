'use client'

import { useLayoutEffect, useRef } from 'react'
import { sense } from './lib/present'
import type { Suggestion } from './lib/suggest'
import styles from './coin.module.css'

// What the word could become, in one row. The chosen one is previewed in
// the word above; Tab (or a tap) takes it.

const POS: Record<string, string> = { 'n.': 'noun', 'adj.': 'adjective', 'adv.': 'adverb', 'v.': 'verb' }

// A prefix goes in front (anti-), an ending after (-phagy); a part being
// typed is shown whole.
function form(s: Suggestion) {
  if (s.kind === 'prefix') return `${s.insert}-`
  if (s.kind === 'complete') return s.label
  return `-${s.insert}`
}

const gloss = (s: Suggestion) => (s.kind === 'derive' ? (POS[s.pos ?? ''] ?? '') : sense(s.morpheme))

type Props = {
  options: Suggestion[]
  selected: number
  onChoose: (index: number) => void
  onPreview: (index: number) => void
}

export default function Choices({ options, selected, onChoose, onPreview }: Props) {
  const list = useRef<HTMLDivElement>(null)
  const mark = useRef<HTMLSpanElement>(null)

  // The underline slides to the chosen one, which is kept in view.
  useLayoutEffect(() => {
    const chosen = list.current?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (!chosen || !mark.current) return
    mark.current.style.setProperty('--x', `${chosen.offsetLeft}px`)
    mark.current.style.setProperty('--w', `${chosen.offsetWidth}px`)
    mark.current.dataset.origin = chosen.dataset.origin
    chosen.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  })

  return (
    <div ref={list} className={styles.choices} role="listbox" aria-label="Suggestions" data-empty={!options.length || undefined}>
      {options.map((s, i) => (
        <button
          key={s.kind + s.morpheme.id + s.label}
          type="button"
          tabIndex={-1}
          role="option"
          aria-selected={i === selected}
          data-origin={s.morpheme.origin}
          className={styles.choice}
          onMouseDown={(e) => {
            e.preventDefault()
            onChoose(i)
          }}
          // Preview on hover, but only when the mouse really moves: not when
          // the list changes under a resting pointer.
          onPointerMove={(e) => e.pointerType === 'mouse' && i !== selected && onPreview(i)}
        >
          <span className={styles.choiceForm}>{form(s)}</span>
          <span className={styles.choiceGloss}>{gloss(s)}</span>
        </button>
      ))}
      {options.length > 0 && <span ref={mark} className={styles.choiceMark} aria-hidden />}
    </div>
  )
}
