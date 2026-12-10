'use client'

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { contraries, counterparts } from './lib/associate'
import type { Analysis, Option } from './lib/analyze'
import type { Attested } from './lib/attested'
import { letter } from './lib/letters'
import { ORIGINS, type Morpheme } from './lib/lexicon'
import { sense } from './lib/present'
import styles from './coin.module.css'

// The word under the caret, set as large as the stage allows. Under each of
// its parts, a hairline in the colour of the part's language, the word it
// comes from and what that meant. A suggestion shows in pale ink where it
// would go; letters it would drop are struck through.

const FAMILY = '"Noto Serif Display Variable", Georgia, serif'

// typed: the letter's place in the word as typed (null for a suggestion);
// struck: a typed letter the chosen derivative would drop (phag·e → phag·y).
type Glyph = { ch: string; at: number; typed: number | null; ghost: boolean; struck: boolean }
type Group = {
  key: string
  kind: 'morpheme' | 'link' | 'pending' | 'plain'
  ghost: boolean // nothing of it typed yet
  morpheme: Morpheme | null
  glyphs: Glyph[]
}

// Typed letters first, the rest of a suggestion ghosted: in front of the
// word for a prefix, after it otherwise.
function build(word: string, analysis: Analysis | null, option: Option | null, hollow: boolean): Group[] {
  const groups: Group[] = []
  let at = 0 // letters of the word used so far
  let n = 0 // glyphs laid out so far
  const add = (kind: Group['kind'], m: Morpheme | null, form: string, typed: number) => {
    groups.push({
      key: `${kind}:${n}:${form}:${m?.id ?? ''}:${typed === 0}`,
      kind,
      ghost: typed === 0,
      morpheme: m,
      glyphs: [...form].map((ch, i) =>
        i >= typed
          ? { ch, at: n++, typed: null, ghost: true, struck: false }
          : { ch: word[at], at: n++, typed: at++, ghost: false, struck: false },
      ),
    })
  }

  if (option?.kind === 'prefix') add('morpheme', option.morpheme, option.insert, 0)
  if (!analysis) {
    add('plain', null, word, hollow ? 0 : word.length)
    return groups
  }
  // Prefixes only so far (hyp): the whole word is a morpheme being typed.
  if (option?.kind === 'complete' && !analysis.pending) {
    add('pending', option.morpheme, option.label, word.length)
    return groups
  }
  for (const p of analysis.pieces) add(p.morpheme ? 'morpheme' : 'link', p.morpheme, p.text, p.text.length)
  const { pending } = analysis
  if (pending && option?.kind === 'complete') add('pending', option.morpheme, option.label, pending.length)
  else if (pending) add('pending', null, pending, pending.length)
  else if (option?.kind === 'next') {
    const form = option.morpheme.forms[0]
    const link = option.insert.slice(0, option.insert.length - form.length)
    if (link) add('link', null, link, 0)
    add('morpheme', option.morpheme, form, 0)
  } else if (option?.kind === 'derive') {
    // Only what changes: phag·e → phag·y strikes the e and adds the y.
    const typed = groups.flatMap((g) => g.glyphs).filter((g) => !g.ghost)
    const tail = typed.slice(typed.length - option.replace)
    let same = 0
    while (same < tail.length && tail[same].ch === option.insert[same]) same++
    for (const g of tail.slice(same)) g.struck = true
    add('morpheme', option.morpheme, option.insert.slice(same), 0)
  }
  return groups
}

let canvas: HTMLCanvasElement | null = null
function widths(text: string) {
  canvas ??= document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const at = (stretch: string) => {
    ctx.font = `${stretch} 400 100px ${FAMILY}`
    return ctx.measureText(text).width / 100
  }
  return { normal: at('normal'), condensed: at('extra-condensed') }
}

const LETTER = 1.16 // em a line of letters takes, descenders included
const UNDER = 20 // px from the letters to the first label: hairline and gap
const TIER = 44 // px a row of labels takes
const MAX = 260 // px: the largest the word is set

// As big as the stage allows; a long word first condenses (the face has a
// width axis, 62.5–100%), and only then gets smaller.
function fit(text: string, room: number, height: number, tiers: number) {
  const max = Math.max(36, Math.min(MAX, (height - UNDER - tiers * TIER) / LETTER))
  const w = widths(text)
  if (w.normal * max <= room) return { size: max, stretch: 100 }
  if (w.condensed * max <= room) {
    const t = (room / max - w.condensed) / (w.normal - w.condensed)
    return { size: max, stretch: 62.5 + 37.5 * t }
  }
  return { size: Math.max(28, room / w.condensed), stretch: 62.5 }
}

function useFontReady() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let live = true
    document.fonts
      .load(`400 100px ${FAMILY}`)
      .catch(() => {})
      .then(() => live && setReady(true))
    return () => {
      live = false
    }
  }, [])
  return ready
}

function useSize(ref: React.RefObject<HTMLElement | null>) {
  const [size, setSize] = useState({ width: 0, height: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ width, height })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])
  return size
}

// Labels under short parts can run into each other: each drops to the first
// row where it clears the one before it.
function tierLabels(root: HTMLElement, limit: number): number {
  const ends: number[] = []
  for (const label of root.querySelectorAll<HTMLElement>('[data-label]')) {
    label.style.setProperty('--tier', '0')
    label.style.setProperty('--shift', '0px')
    let { left, right } = label.getBoundingClientRect()
    // One that would run off the page moves left to stay on it.
    const shift = Math.max(0, Math.min(right - limit, left - root.getBoundingClientRect().left))
    left -= shift
    right -= shift
    let tier = ends.findIndex((end) => left >= end + 14)
    if (tier < 0) tier = ends.length
    ends[tier] = right
    label.style.setProperty('--tier', String(tier))
    label.style.setProperty('--shift', `${shift}px`)
  }
  return Math.max(1, ends.length)
}

type Props = {
  word: string
  analysis: Analysis | null
  option: Option | null
  caret: number | null // within the word, while it is being typed
  attested: Attested | null
  hollow?: boolean // nothing typed: the word shown in pale ink
}

export default function Word({ word, analysis, option, caret, attested, hollow = false }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const row = useRef<HTMLDivElement>(null)
  const ready = useFontReady()
  const { width, height } = useSize(box)
  const [tiers, setTiers] = useState(1)
  const [open, setOpen] = useState<string | null>(null) // the part whose details are shown
  const groups = useMemo(() => build(word, analysis, option, hollow), [word, analysis, option, hollow])
  const single = !analysis && !hollow && word.length === 1 ? letter(word) : null
  const text = groups.flatMap((g) => g.glyphs.map((gl) => gl.ch)).join('')
  const typed = groups.reduce((n, g) => n + g.glyphs.filter((gl) => !gl.ghost).length, 0)
  const { size, stretch } = useMemo(
    () => (ready && width ? fit(text, width, height, tiers) : { size: 96, stretch: 100 }),
    [ready, text, width, height, tiers],
  )

  // Letters that arrive together ink in one after another: an accepted
  // suggestion, or a whole word when the caret moves to another.
  const previous = useRef({ word: '', typed: 0 })
  const burst = previous.current.word && word.startsWith(previous.current.word) ? previous.current.typed : 0
  useEffect(() => {
    previous.current = { word, typed }
  })

  useEffect(() => setOpen(null), [word])
  useEffect(() => {
    if (!open) return
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== 'Escape') return
      if (e instanceof MouseEvent && (e.target as Element).closest?.('[data-label]')) return
      setOpen(null)
    }
    document.addEventListener('keydown', close)
    document.addEventListener('mousedown', close)
    return () => {
      document.removeEventListener('keydown', close)
      document.removeEventListener('mousedown', close)
    }
  }, [open])

  useLayoutEffect(() => {
    if (!row.current) return
    const measure = () =>
      row.current && box.current && setTiers(tierLabels(row.current, box.current.getBoundingClientRect().right))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(row.current)
    return () => observer.disconnect()
  })

  return (
    <div ref={box} className={styles.specimen}>
      <div
        className={styles.word}
        style={{ fontSize: `${size}px`, fontStretch: `${stretch}%` } as React.CSSProperties}
        data-ready={ready || undefined}
        data-hollow={hollow || undefined}
      >
        <div ref={row} className={styles.row} aria-label={word}>
          {groups.map((g) => (
            <span
              key={g.key}
              className={styles.group}
              data-kind={g.kind}
              data-ghost={g.ghost || undefined}
              data-origin={g.morpheme?.origin}
            >
              <span className={styles.letters}>
                {g.glyphs.map((gl) => (
                  <span
                    key={`${gl.at}${gl.ch}${gl.ghost}`}
                    className={styles.glyph}
                    data-ghost={gl.ghost || undefined}
                    data-struck={gl.struck || undefined}
                    style={{ '--burst': Math.max(0, gl.at - burst) } as React.CSSProperties}
                  >
                    {gl.ch}
                    {caret !== null && gl.typed === caret && <i key={`c${caret}`} className={styles.caret} />}
                    {caret !== null && caret === word.length && gl.typed === word.length - 1 && (
                      <i key={`c${caret}`} className={styles.caret} data-after />
                    )}
                  </span>
                ))}
              </span>
              {(g.kind === 'morpheme' || g.kind === 'pending' || (single && g.kind === 'plain')) && (
                <span className={styles.rule} />
              )}
              {g.morpheme && g.kind !== 'link' && (
                <span
                  className={styles.label}
                  data-label
                  data-open={open === g.key || undefined}
                  onMouseDown={(e) => {
                    e.preventDefault()
                    setOpen(open === g.key ? null : g.key)
                  }}
                >
                  <span className={styles.source}>{g.morpheme.source}</span>
                  {sense(g.morpheme) && <span className={styles.sense}>{sense(g.morpheme)}</span>}
                  {open === g.key && <Detail m={g.morpheme} attested={attested} word={word} />}
                </span>
              )}
              {single && g.kind === 'plain' && (
                // One letter: where it came from, Phoenician by way of Greek.
                <span className={styles.label} data-label data-letter>
                  <span className={styles.source}>
                    {single.phoenician && <span className={styles.phoenician}>{single.phoenician.glyph}</span>}{' '}
                    {single.greek?.glyph}
                  </span>
                  <span className={styles.sense}>
                    {single.phoenician ? `${single.phoenician.name}, ${single.phoenician.meaning}` : single.greek?.name}
                  </span>
                </span>
              )}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

// A part, opened: its language, its meaning in full, the same sense in
// other languages, the opposite, and real words built on it.
function Detail({ m, attested, word }: { m: Morpheme; attested: Attested | null; word: string }) {
  const same = counterparts(m).slice(0, 2)
  const opposite = contraries(m).slice(0, 1)
  const kin = attested?.kin(m, 5, word) ?? []
  // Opens under its part, moved left if it would run off the page.
  const card = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = card.current
    if (!el) return
    el.style.removeProperty('--nudge')
    const over = el.getBoundingClientRect().right - (document.documentElement.clientWidth - 12)
    if (over > 0) el.style.setProperty('--nudge', `${over}px`)
  })
  return (
    <span ref={card} className={styles.detail} role="dialog" data-origin={m.origin}>
      <span className={styles.detailHead}>
        {ORIGINS[m.origin].name} <span className={styles.source}>{m.source}</span>
      </span>
      <span className={styles.detailGloss}>{m.gloss}</span>
      {(same.length > 0 || opposite.length > 0) && (
        <span className={styles.detailRel}>
          {same.map((o) => (
            <span key={o.id} data-origin={o.origin}>
              ≈ <span className={styles.source}>{o.source}</span>{' '}
            </span>
          ))}
          {opposite.map((o) => (
            <span key={o.id} data-origin={o.origin}>
              ↔ <span className={styles.source}>{o.source}</span> {sense(o)}
            </span>
          ))}
        </span>
      )}
      {kin.length > 0 && <span className={styles.detailKin}>{kin.join(', ')}</span>}
    </span>
  )
}
