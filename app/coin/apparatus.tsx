'use client'

import { letter } from './lib/letters'
import { charName, codePoint } from './lib/present'
import styles from './coin.module.css'

// The instrument panel along the foot of the page: the character at the
// caret under a loupe, the rhythm of the last keystrokes, and a log of what
// each one did to the reading of the word.

export type Event = {
  id: number
  at: number // wall-clock ms
  dt: number | null // ms since the keystroke before
  kind: 'type' | 'erase' | 'accept' | 'set' | 'edit'
  text: string
  reading: string // the word as read just after
}

const VISIBLE: Record<string, string> = { ' ': '␣', '\n': '↵', '\t': '⇥' }
const visible = (ch: string) => VISIBLE[ch] ?? ch

const SIGNS: Record<Event['kind'], string> = { type: '+', erase: '−', accept: '⇥', set: '¶', edit: '±' }

function clock(at: number) {
  const d = new Date(at)
  const two = (n: number) => String(n).padStart(2, '0')
  return `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}.${String(d.getMilliseconds()).padStart(3, '0')}`
}

const BARS = 48
const SLOW = 600 // ms: a pause this long or longer fills the bar

function Rhythm({ events }: { events: Event[] }) {
  const gaps = events.filter((e) => e.dt !== null).slice(-BARS)
  return (
    <svg className={styles.rhythm} viewBox={`0 0 ${BARS * 4} 20`} preserveAspectRatio="none" aria-hidden>
      {gaps.map((e, i) => {
        const h = Math.max(1.5, Math.min(1, e.dt! / SLOW) * 20)
        return (
          <rect
            key={e.id}
            x={(BARS - gaps.length + i) * 4}
            y={20 - h}
            width="2"
            height={h}
            data-kind={e.kind}
          />
        )
      })}
    </svg>
  )
}

// The letter's descent in one line: 𐤂 › Γ › C.
function Lineage({ ch }: { ch: string }) {
  const l = letter(ch)
  if (!l) return null
  return (
    <span className={styles.lineageLine}>
      {l.phoenician && (
        <>
          <span className={styles.phoenician}>{l.phoenician.glyph}</span> {l.phoenician.name} ›{' '}
        </>
      )}
      {l.greek && <>{l.greek.glyph} ›{' '}</>}
      {ch.toUpperCase()}
    </span>
  )
}

export default function Apparatus({ char, events }: { char: string | null; events: Event[] }) {
  const last = events.at(-1)
  return (
    <footer className={styles.apparatus}>
      <div className={styles.loupe}>
        {char ? (
          <>
            <span className={styles.loupeGlyph}>{visible(char)}</span>
            <span className={styles.code}>{codePoint(char)}</span>
            <span className={styles.name}>{charName(char) || '—'}</span>
            <Lineage ch={char} />
          </>
        ) : (
          <span className={styles.name}>no character at the caret</span>
        )}
      </div>
      <div className={styles.tempo}>
        <Rhythm events={events} />
        <span className={styles.code}>Δ {last?.dt != null ? `${Math.round(last.dt)} ms` : '—'}</span>
      </div>
      <ol className={styles.log}>
        {events.slice(-3).map((e) => (
          <li key={e.id}>
            <time>{clock(e.at)}</time>
            <span className={styles.sign}>
              {SIGNS[e.kind]} {e.kind === 'type' || e.kind === 'erase' ? visible(e.text) : e.text}
            </span>
            <span className={styles.logReading}>{e.reading}</span>
          </li>
        ))}
      </ol>
    </footer>
  )
}
