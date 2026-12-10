'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Apparatus, { type Event } from './apparatus'
import { Abbreviations, Attestation } from './attestation'
import { Entry, Signs, Suggestions } from './entry'
import { isQuiet, read, wordAt } from './lib/analyze'
import { FUNCTION_WORDS, functionReading } from './lib/function-words'
import { LEXICON } from './lib/lexicon'
import { ordinal, parseLine, roman, romanDate } from './lib/present'
import { suggest } from './lib/suggest'
import Manuscript from './manuscript'
import Specimen from './specimen'
import { useAttested } from './use-attested'
import styles from './coin.module.css'

const STORAGE = 'coin:text'
const KEPT_EVENTS = 64

// Keep the case of what was typed: "Chr" completes to "Chron", "CHR" to "CHRON".
function matchCase(insert: string, typed: string, fromStart: boolean) {
  if (typed.length > 1 && typed === typed.toUpperCase()) return insert.toUpperCase()
  if (fromStart && typed[0] !== typed[0].toLowerCase()) return insert[0].toUpperCase() + insert.slice(1)
  return insert
}

const hhmm = (at: number) => new Date(at).toTimeString().slice(0, 5)
const isLetter = (ch: string | undefined) => !!ch && /[a-z]/i.test(ch)

type Span = { start: number; end: number; word: string }

export default function Editor() {
  const ref = useRef<HTMLTextAreaElement>(null)
  const loaded = useRef(false)
  const attested = useAttested()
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

  const word = subject?.word ?? ''
  const quiet = subject ? isQuiet(word) : false
  const analysis = useMemo(() => (subject && !quiet ? read(word) : null), [word, quiet])
  const sections = useMemo(
    () => (subject && !quiet && dismissed !== subject.start ? suggest(word, analysis, attested) : []),
    [word, subject?.start, quiet, analysis, attested, dismissed],
  )
  const options = useMemo(() => sections.flatMap((s) => s.items), [sections])
  const current = Math.min(selected, Math.max(options.length - 1, 0))
  const option = options[current] ?? null

  const optionsKey = options.map((o) => o.kind + o.label).join(' ')
  useEffect(() => setSelected(0), [optionsKey])
  useEffect(() => {
    if (subject?.start !== dismissed) setDismissed(null)
  }, [subject?.start])

  const stats = useMemo(() => {
    const words = text.match(/\p{L}+/gu) ?? []
    let morphemes = 0
    const coined = new Set<string>()
    for (const w of words) {
      const a = read(w)
      morphemes += a?.pieces.filter((p) => p.morpheme).length ?? 0
      if (attested && a && !a.pending && w.length > 3 && attested.tier(w) === null) coined.add(w.toLowerCase())
    }
    return { words: words.length, chars: [...text].length, morphemes, coined: attested ? coined.size : null }
  }, [text, attested])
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
    // Undo puts back what a suggestion replaced, selected; a caret after it
    // keeps the word on stage with its alternatives.
    const type = (e.nativeEvent as InputEvent).inputType
    if (type === 'historyUndo' || type === 'historyRedo') {
      const end = e.currentTarget.selectionEnd
      e.currentTarget.setSelectionRange(end, end)
    }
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

  // Replace [from, to) with `insert` through the browser's own editing, so
  // undo works, then put the caret at `caretAfter` (default: after it).
  const edit = (from: number, to: number, insert: string, label: string, caretAfter?: number) => {
    const el = ref.current
    if (!el) return
    el.focus()
    el.setSelectionRange(from, to)
    accepting.current = label
    if (!document.execCommand('insertText', false, insert)) {
      el.setRangeText(insert, from, to, 'end')
      accepting.current = null
      log('accept', label, readingAt(el.value, from + insert.length))
      setText(el.value)
    }
    if (caretAfter !== undefined) el.setSelectionRange(caretAfter, caretAfter)
    track()
  }

  const choose = (index: number) => {
    const s = options[index]
    const span = subject
    if (!s || !span) return
    const w = span.word
    if (s.kind === 'prefix') {
      const upper = w.length > 1 && w === w.toUpperCase()
      const capital = !upper && w[0] !== w[0].toLowerCase()
      const after = span.end + s.insert.length
      if (capital) edit(span.start, span.start + 1, s.insert[0].toUpperCase() + s.insert.slice(1) + w[0].toLowerCase(), s.label, after)
      else edit(span.start, span.start, upper ? s.insert.toUpperCase() : s.insert, s.label, after)
      return
    }
    // Keep whatever of the end is already right, and change only the rest:
    // undo then takes back just the change.
    const from = span.end - s.replace
    const insert = matchCase(s.insert, w, from === span.start)
    const typed = text.slice(from, span.end).toLowerCase()
    let same = 0
    while (same < typed.length && insert[same]?.toLowerCase() === typed[same]) same++
    if (same === insert.length && same === typed.length) return
    edit(from + same, span.end, insert.slice(same), s.label)
  }

  // A real word from the attestation column, in place of the word on stage.
  const replace = (with_: string) => {
    if (!subject) return
    edit(subject.start, subject.end, matchCase(with_, subject.word, true), with_)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!live) return
    if (e.key === 'Escape' && options.length) {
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
  // The letter under study: the one just typed, else the first of the word
  // (caret at its start), else its last (the word was left behind).
  const focus = !subject
    ? null
    : live && caret !== null
      ? isLetter(text[caret - 1])
        ? text[caret - 1]
        : text[caret]
      : word.at(-1)!
  const fw = FUNCTION_WORDS.has(word.toLowerCase())
  const note = !subject
    ? undefined
    : fw
      ? undefined
      : word.length === 1
        ? `the ${ordinal(word.toLowerCase().charCodeAt(0) - 96)} letter`
        : quiet
          ? 'passed over'
          : !analysis
            ? 'unanalysed'
            : undefined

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
          {stats.coined !== null && <span>neol. {stats.coined}</span>}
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
            word={word}
            analysis={fw ? functionReading(word) : quiet ? null : analysis}
            option={option}
            caret={live && caret !== null ? caret - live.start : null}
            focus={isLetter(focus ?? undefined) ? focus : null}
            note={note}
          />
        ) : (
          <Specimen word="coin" analysis={null} option={null} caret={null} hollow note="begin a word below" />
        )}

        <div className={styles.reading}>
          {subject ? (
            <Entry word={word} analysis={analysis} quiet={quiet} attested={attested} />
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
          {options.length > 0 ? (
            <Suggestions word={word} sections={sections} selected={current} onChoose={choose} />
          ) : (
            <Signs />
          )}
          {subject && word.length > 1 ? (
            <Attestation word={word} analysis={analysis} attested={attested} onReplace={replace} />
          ) : (
            <Abbreviations />
          )}
        </div>

        <p className={styles.colophon}>
          Construction readings from {LEXICON.length} morphemes; attestation from SCOWL
          {attested ? `, ${attested.size.toLocaleString('en')} words` : ''}. Not a record of usage.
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
