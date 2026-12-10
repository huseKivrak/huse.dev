'use client'

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { align } from './lib/align'
import type { Analysis, Option } from './lib/analyze'
import type { Morpheme } from './lib/lexicon'
import { abbr, sense } from './lib/present'
import Littera from './littera'
import styles from './coin.module.css'

// The word being drafted, set as a type specimen: every letter numbered,
// standing on drawn metric lines, over the source letter it came from, and
// bracketed into morphemes with their sources beneath.

const FAMILY = '"Noto Serif Display Variable", Georgia, serif'

// typed: where the letter is in the word as typed (null for a suggestion);
// struck: a typed letter the chosen derivative would drop (phag·e → phag·y).
type Glyph = { ch: string; at: number; typed: number | null; ghost: boolean; struck: boolean }
type Seg = { src: string; glyphs: Glyph[] }
type Group = {
  key: string
  kind: 'morpheme' | 'link' | 'pending' | 'plain'
  ghost: boolean // nothing typed yet: a suggestion shown in outline
  morpheme: Morpheme | null
  caption?: string // in place of the morpheme's sense, for a derivative
  segs: Seg[]
}

// Lay the word out as groups of segments of glyphs. Typed letters come from
// the word itself (keeping its case); the rest of a suggestion is ghosted,
// in front of the word for a prefix, after it otherwise.
function build(word: string, analysis: Analysis | null, option: Option | null, hollow: boolean): Group[] {
  const groups: Group[] = []
  let at = 0 // letters of the word used so far
  let n = 0 // glyphs laid out so far
  const add = (kind: Group['kind'], m: Morpheme | null, form: string, typed: number, caption?: string) => {
    const key = `${kind}:${n}:${form}:${m?.id ?? ''}:${typed === 0}`
    const segs = m ? align(form, m) : [...form].map((ch) => ({ text: ch, src: '' }))
    let used = 0
    groups.push({
      key,
      kind,
      ghost: typed === 0,
      morpheme: m,
      caption,
      segs: segs.map((seg) => ({
        src: seg.src,
        glyphs: [...seg.text].map((ch) => {
          const ghost = used++ >= typed
          if (ghost) return { ch, at: n++, typed: null, ghost, struck: false }
          return { ch: word[at], at: n++, typed: at++, ghost, struck: false }
        }),
      })),
    })
  }

  if (option?.kind === 'prefix') add('morpheme', option.morpheme, option.insert, 0)
  if (!analysis) {
    add('plain', null, word.toLowerCase(), hollow ? 0 : word.length)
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
    let drop = option.replace
    const typed = groups.flatMap((g) => g.segs.flatMap((s) => s.glyphs)).filter((g) => !g.ghost)
    for (let i = typed.length - 1; i >= 0 && drop > 0; i--, drop--) typed[i].struck = true
    const caption = [option.pos, option.gloss && `‘${option.gloss}’`].filter(Boolean).join(' ')
    add('morpheme', option.morpheme, option.insert, 0, caption)
  }
  return groups
}

let canvas: HTMLCanvasElement | null = null
function context() {
  canvas ??= document.createElement('canvas')
  return canvas.getContext('2d')!
}

// The display face's vertical metrics, as fractions of the em.
type Metrics = { base: number; asc: number; cap: number; x: number; desc: number }

function measureMetrics(): Metrics {
  const ctx = context()
  ctx.font = `400 100px ${FAMILY}`
  const m = (s: string) => ctx.measureText(s)
  const box = m('Hxhp')
  const ascent = box.fontBoundingBoxAscent / 100
  const descent = box.fontBoundingBoxDescent / 100
  return {
    // Where the baseline falls in a line box of line-height 1.
    base: (1 - ascent - descent) / 2 + ascent,
    asc: m('h').actualBoundingBoxAscent / 100,
    cap: m('H').actualBoundingBoxAscent / 100,
    x: m('x').actualBoundingBoxAscent / 100,
    desc: m('p').actualBoundingBoxDescent / 100,
  }
}

// Width of `text` in ems, at normal width and fully condensed.
function measureWidths(text: string) {
  const ctx = context()
  const at = (stretch: string) => {
    ctx.font = `${stretch} 400 100px ${FAMILY}`
    return ctx.measureText(text).width / 100
  }
  return { normal: at('normal'), condensed: at('extra-condensed') }
}

const TRACKING = 0.015 // em between letters

// Height the specimen needs besides the letters themselves: letter numbers,
// source letters, bracket, and the label tiers.
const chrome = (tiers: number) => 16 + 25 + 14 + 6 + tiers * 40 + 8
const LETTER = 1.12 // em: line-height 1 plus room for descenders

// As big as the stage allows; a long word first condenses (the face has a
// width axis, 62.5–100%), and only then gets smaller.
function fit(text: string, room: number, height: number, tiers: number) {
  const max = Math.max(32, Math.min(320, (height - chrome(tiers)) / LETTER))
  const w = measureWidths(text)
  const track = TRACKING * text.length
  const normal = w.normal + track
  const condensed = w.condensed + track
  if (normal * max <= room) return { size: max, stretch: 100 }
  if (condensed * max <= room) {
    const t = (room / max - condensed) / (normal - condensed)
    return { size: max, stretch: 62.5 + 37.5 * t }
  }
  return { size: Math.max(24, room / condensed), stretch: 62.5 }
}

function useFontsReady() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let live = true
    const face = '"Noto Serif Display Variable"'
    Promise.all([document.fonts.load(`400 100px ${face}`), document.fonts.load(`italic 400 100px ${face}`)])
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

// Labels under short morphemes can run into each other: drop each one to the
// first tier where it clears the label before it.
function tierLabels(root: HTMLElement): number {
  const labels = [...root.querySelectorAll<HTMLElement>('[data-label]')]
  const ends: number[] = []
  for (const label of labels) {
    const { left, right } = label.getBoundingClientRect()
    let tier = ends.findIndex((end) => left >= end + 10)
    if (tier < 0) tier = ends.length
    ends[tier] = right
    label.style.setProperty('--tier', String(tier))
  }
  const tiers = Math.max(1, ends.length)
  root.style.setProperty('--tiers', String(tiers))
  return tiers
}

type Props = {
  word: string
  analysis: Analysis | null
  option: Option | null
  caret: number | null // within the word, when it is being typed
  focus?: string | null // the letter to study beside the word, when there is room
  note?: string // shown in place of morpheme labels
  hollow?: boolean // the whole word in outline: a specimen of nothing yet typed
}

// Room the letter card needs beside the word.
const CARD = 400

export default function Specimen({ word, analysis, option, caret, focus, note, hollow = false }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const row = useRef<HTMLDivElement>(null)
  const ready = useFontsReady()
  const { width, height } = useSize(box)
  const [tiers, setTiers] = useState(1)
  const [extent, setExtent] = useState(0) // the word's width, labels included
  const groups = useMemo(() => build(word, analysis, option, hollow), [word, analysis, option, hollow])
  const text = groups.flatMap((g) => g.segs.flatMap((s) => s.glyphs.map((gl) => gl.ch))).join('')
  const typed = groups.reduce((n, g) => n + g.segs.reduce((k, s) => k + s.glyphs.filter((gl) => !gl.ghost).length, 0), 0)
  const metrics = useMemo(() => (ready ? measureMetrics() : null), [ready])
  const gutter = width < 640 ? 0 : 88
  const { size, stretch } = useMemo(
    () => (ready && width ? fit(text, width - gutter - 8, height, tiers) : { size: 96, stretch: 100 }),
    [ready, text, width, height, gutter, tiers],
  )

  // Letters that arrive together ink in one after another: an accepted
  // suggestion, or a whole word when the caret lands on a different one.
  const previous = useRef({ word: '', typed: 0 })
  const burst = previous.current.word && word.startsWith(previous.current.word) ? previous.current.typed : 0
  useEffect(() => {
    previous.current = { word, typed }
  })

  useLayoutEffect(() => {
    if (!row.current) return
    const measure = () => {
      if (!row.current) return
      setTiers(tierLabels(row.current))
      setExtent(row.current.scrollWidth)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(row.current)
    return () => observer.disconnect()
  })

  const style = {
    fontSize: `${size}px`,
    fontStretch: `${stretch}%`,
    '--gutter': `${gutter}px`,
    ...(metrics && {
      '--base': metrics.base,
      '--asc': metrics.asc,
      '--cap': metrics.cap,
      '--x': metrics.x,
      '--desc': metrics.desc,
    }),
  } as React.CSSProperties

  return (
    <div ref={box} className={styles.specimen}>
      <div className={styles.word} style={style} data-ready={ready || undefined}>
        {metrics && (
          <div className={styles.guides} aria-hidden>
            <Guide name="ascender" at="asc" value={metrics.asc} />
            {/* Unlabelled when the word is set too small to keep the two labels apart. */}
            <Guide name="cap height" at="cap" value={metrics.cap} bare={(metrics.cap - metrics.x) * size < 24} />
            <Guide name="x-height" at="x" value={metrics.x} />
            <Guide name="baseline" at="base" value={0} />
            <Guide name="descender" at="desc" value={metrics.desc} />
          </div>
        )}
        <div ref={row} className={styles.row} aria-label={word}>
          {groups.map((g) => (
            <span
              key={g.key}
              className={styles.group}
              data-kind={g.kind}
              data-ghost={g.ghost || undefined}
              data-origin={g.morpheme?.origin}
            >
              <span className={styles.segs}>
                {g.segs.map((seg, i) => (
                  <span key={i} className={styles.seg}>
                    <span className={styles.letters}>
                      {seg.glyphs.map((gl) => (
                        <span
                          key={`${gl.at}${gl.ch}${gl.ghost}`}
                          className={styles.glyph}
                          data-ghost={gl.ghost || undefined}
                          data-struck={gl.struck || undefined}
                          style={{ '--burst': Math.max(0, gl.at - burst) } as React.CSSProperties}
                        >
                          <span className={styles.index}>{String(gl.at + 1).padStart(2, '0')}</span>
                          <span className={styles.letter}>{gl.ch}</span>
                          {caret !== null && gl.typed === caret && <i key={`c${caret}`} className={styles.caret} />}
                          {caret !== null && caret === word.length && gl.typed === word.length - 1 && (
                            <i key={`c${caret}`} className={styles.caret} data-after />
                          )}
                        </span>
                      ))}
                    </span>
                    <span className={styles.src}>{seg.src || ' '}</span>
                  </span>
                ))}
              </span>
              {g.kind !== 'plain' && <span className={styles.bracket} />}
              {g.kind === 'link' && (
                <span className={styles.label} data-link>
                  <span className={styles.linkLabel}>link</span>
                </span>
              )}
              {(g.kind === 'morpheme' || g.kind === 'pending') && (
                <span className={styles.label} data-label>
                  <Label group={g} />
                </span>
              )}
            </span>
          ))}
          {note && (
            <span className={styles.label} data-label data-note>
              {note}
            </span>
          )}
        </div>
      </div>
      {focus && width - gutter - extent >= CARD && <Littera ch={focus} word={word} />}
    </div>
  )
}

function Guide({ name, at, value, bare }: { name: string; at: string; value: number; bare?: boolean }) {
  return (
    <div className={styles.guide} data-at={at}>
      {!bare && (
        <span>
          {name} <b>{value ? value.toFixed(3).replace(/^0/, '') : '0'}</b>
        </span>
      )}
    </div>
  )
}

function Label({ group }: { group: Group }) {
  const m = group.morpheme
  if (!m) return <span className={styles.linkLabel}>unresolved</span>
  return (
    <>
      <span className={styles.labelSource}>
        <span className={styles.abbr}>{abbr(m.origin)}</span> {m.source}
      </span>
      {group.caption ? (
        <span className={styles.labelSense}>{group.caption}</span>
      ) : (
        sense(m) && (
          <span className={styles.labelSense}>
            ‘{sense(m)}’{group.ghost || group.kind === 'pending' ? '?' : ''}
          </span>
        )
      )}
    </>
  )
}
