'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Apparatus, { type Event } from './apparatus'
import { Alternatives, Entry } from './entry'
import { analyze, isQuiet, wordAt, type Analysis } from './lib/analyze'
import { LEXICON } from './lib/lexicon'
import { parseLine, roman, romanDate } from './lib/present'
import Manuscript from './manuscript'
import Specimen from './specimen'
import styles from './coin.module.css'

const STORAGE = 'coin:text'
const KEPT_EVENTS = 64

// Readings never change for a given word, so each is worked out once.
const readings = new Map<string, Analysis | null>()
function read(word: string): Analysis | null {
  const key = word.toLowerCase()
  if (!readings.has(key)) readings.set(key, analyze(key))
  return readings.get(key) ?? null
}

// Keep the case of what was typed: "Chr" completes to "Chron", "CHR" to "CHRON".
function matchCase(insert: string, typed: string, fromStart: boolean) {
  if (typed.length > 1 && typed === typed.toUpperCase()) return insert.toUpperCase()
  if (fromStart && typed[0] !== typed[0].toLowerCase()) return insert[0].toUpperCase() + insert.slice(1)
  return insert
}

const hhmm = (at: number) => new Date(at).toTimeString().slice(0, 5)

type Span = { start: number; end: number; word: string }

export default function Editor() {
  const ref = useRef<HTMLTextAreaElement>(null)
  const loaded = useRef(false)
  const [text, setText] = useState('')
  // The caret, or null when there's a selection or the manuscript isn't focused.
  const [caret, setCaret] = useState<number | null>(null)
  // The last word the caret was in: it stays on stage once you move past it.
  const [last, setLast] = useState<Span | null>(null)
  // The word (by where it starts) whose suggestions were put away with esc.
  const [dismissed, setDismissed] = useState<number | null>(null)
  const [selected, setSelected] = useState(0)
  const [events, setEvents] = useState<Event[]>([])
  const [stamp, setStamp] = useState<(Span & { at: number }) | null>(null)
  const [date, setDate] = useState('')
  const accepting = useRef<string | null>(null)
  const lastKey = useRef<number | null>(null)
  const eventId = useRef(0)

  // The text lives in this browser only, saved as you type.
  useEffect(() => {
    setText(localStorage.getItem(STORAGE) ?? '')
    setDate(romanDate(new Date()))
    loaded.current = true
  }, [])
  useEffect(() => {
    if (!loaded.current) return
    const timer = setTimeout(() => localStorage.setItem(STORAGE, text), 300)
    return () => clearTimeout(timer)
  }, [text])

  const live = caret === null ? null : wordAt(text, caret)
  useEffect(() => {
    if (live) setLast(live)
  }, [live?.start, live?.word])
  const kept = !live && last && text.slice(last.start, last.end) === last.word ? last : null
  const subject = live ?? kept

  const analysis = useMemo(() => (subject ? read(subject.word) : null), [subject?.word])
  const quiet = subject ? isQuiet(subject.word) : false
  const suggesting = live && analysis && dismissed !== live.start
  const options = suggesting ? analysis.options : []
  const current = Math.min(selected, Math.max(options.length - 1, 0))
  const option = options[current] ?? null

  const optionsKey = options.map((o) => o.label).join(' ')
  useEffect(() => setSelected(0), [optionsKey])
  useEffect(() => {
    if (live?.start !== dismissed) setDismissed(null)
  }, [live?.start])

  const stats = useMemo(() => {
    const words = text.match(/\p{L}+/gu) ?? []
    let morphemes = 0
    for (const w of words) morphemes += read(w)?.pieces.filter((p) => p.morpheme).length ?? 0
    return { words: words.length, chars: [...text].length, morphemes }
  }, [text])
  const section = subject ? (text.slice(0, subject.start).match(/\p{L}+/gu) ?? []).length + 1 : 0

  const track = () => {
    const el = ref.current
    if (el) setCaret(el.selectionStart === el.selectionEnd ? el.selectionStart : null)
  }

  // Follow the caret however it moves: typing, arrows, clicks. (React's
  // onSelect misses all of it when autoFocus focused the textarea before
  // React was listening.)
  useEffect(() => {
    const el = ref.current
    const follow = () => document.activeElement === el && track()
    follow()
    document.addEventListener('selectionchange', follow)
    return () => document.removeEventListener('selectionchange', follow)
  }, [])

  const log = (kind: Event['kind'], what: string, reading: string) => {
    const now = performance.now()
    const keystroke = kind !== 'set'
    const dt = keystroke && lastKey.current !== null ? now - lastKey.current : null
    if (keystroke) lastKey.current = now
    const event = { id: eventId.current++, at: Date.now(), dt, kind, text: what, reading }
    setEvents((es) => [...es.slice(1 - KEPT_EVENTS), event])
  }

  const readingAt = (value: string, at: number) => {
    const w = wordAt(value, at)
    return w ? parseLine(read(w.word), w.word) : ''
  }

  const onChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.currentTarget.value
    const at = e.currentTarget.selectionStart
    const grew = value.length - text.length
    const reading = readingAt(value, at)
    if (accepting.current !== null) {
      log('accept', accepting.current, reading)
      accepting.current = null
    } else if (grew === 1) {
      const ch = value[at - 1]
      log('type', ch, reading)
      // A word is set when what follows it isn't a letter.
      const done = /\p{L}/u.test(ch) ? null : wordAt(value, at - 1)
      if (done) {
        log('set', done.word, readingAt(value, at - 1))
        setStamp({ ...done, at: Date.now() })
      }
    } else if (grew === -1) {
      log('erase', text[at] ?? '', reading)
    } else {
      log('edit', `${Math.abs(grew)} ch`, reading)
    }
    setText(value)
    track()
  }

  const choose = (index: number) => {
    const el = ref.current
    const chosen = options[index]
    if (!el || !live || !chosen) return
    const from = live.end - chosen.replace
    const insert = matchCase(chosen.insert, live.word, from === live.start)
    // Keep the letters already typed and add only what is missing, so that
    // undo takes back just the addition and leaves the caret where it was.
    const typed = el.value.slice(from, live.end)
    const start = insert.toLowerCase().startsWith(typed.toLowerCase()) ? live.end : from
    const add = insert.slice(start - from)
    if (!add) return
    el.focus()
    el.setSelectionRange(start, live.end)
    accepting.current = chosen.label
    // execCommand keeps the browser's own undo history; setRangeText is the fallback.
    if (!document.execCommand('insertText', false, add)) {
      el.setRangeText(add, start, live.end, 'end')
      accepting.current = null
      log('accept', chosen.label, readingAt(el.value, el.selectionStart))
      setText(el.value)
      track()
    }
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!suggesting || !live) return
    if (e.key === 'Escape') {
      e.preventDefault()
      setDismissed(live.start)
      return
    }
    const n = options.length
    if (n === 0) return
    if (e.key === 'Tab' && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault()
      choose(current)
    } else if (e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault()
      setSelected((current + (e.key === 'ArrowDown' ? 1 : n - 1)) % n)
    }
  }

  const status = !subject ? 'idle' : live ? 'drafting' : 'set'
  const stamped = stamp && subject && stamp.start === subject.start && stamp.word === subject.word
  const char = caret !== null && caret > 0 ? [...text.slice(0, caret)].at(-1)! : null
  const note = !subject ? undefined : quiet ? 'function word · passed over' : !analysis ? 'unanalysed' : undefined

  return (
    <main className={styles.page}>
      <header className={styles.head}>
        <p className={styles.title}>
          <b>Coin</b> <i>a lexicon in the making</i>
        </p>
        <p className={styles.stats}>
          <span>w. {stats.words}</span>
          <span>ch. {stats.chars}</span>
          <span>morph. {stats.morphemes}</span>
          <span className={styles.date}>{date}</span>
        </p>
      </header>

      <section className={styles.stage}>
        <div className={styles.meta}>
          <span className={styles.section}>§ {section ? roman(section).toLowerCase() : '—'}</span>
          <span key={stamped ? stamp.at : status} className={styles.status} data-status={status}>
            {status === 'drafting' && 'drafting'}
            {status === 'set' && <>set{stamped && <time> {hhmm(stamp.at)}</time>}</>}
            {status === 'idle' && 'awaiting a word'}
          </span>
        </div>

        {subject ? (
          <Specimen
            word={subject.word}
            analysis={quiet ? null : analysis}
            option={option}
            caret={live && caret !== null ? caret - live.start : null}
            note={note}
          />
        ) : (
          <Specimen word="coin" analysis={null} option={null} caret={null} hollow note="begin a word below" />
        )}

        <div className={styles.reading}>
          {subject ? (
            <Entry word={subject.word} analysis={analysis} quiet={quiet} />
          ) : (
            <div className={styles.entry}>
              <p className={styles.headword}>
                <b>coin</b>, <i>v.</i>
              </p>
              <p className={styles.etym}>
                [‹{' '}
                <span data-origin="fr">
                  <span className={styles.abbr}>OF.</span> <span className={styles.etymSource}>coin</span> ‘wedge;
                  die for stamping money’
                </span>{' '}
                ‹{' '}
                <span data-origin="la">
                  <span className={styles.abbr}>L.</span> <span className={styles.etymSource}>cuneus</span> ‘wedge’
                </span>
                ]
              </p>
              <p className={styles.literal}>To devise a new word. Begin one below.</p>
            </div>
          )}
          <Alternatives options={options} selected={current} onChoose={choose} />
        </div>

        <p className={styles.colophon}>
          Construction readings from {LEXICON.length} morphemes; not a record of attested use.
        </p>
      </section>

      <Manuscript
        ref={ref}
        value={text}
        mark={live}
        onChange={onChange}
        onKeyDown={onKeyDown}
        onFocus={track}
        onBlur={() => setCaret(null)}
        placeholder="Begin a word."
        aria-label="Manuscript"
        autoFocus
      />

      <Apparatus char={char} events={events} />
    </main>
  )
}
