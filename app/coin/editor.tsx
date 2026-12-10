'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Choices from './choices'
import { isQuiet, read, wordAt } from './lib/analyze'
import { FUNCTION_WORDS, functionReading } from './lib/function-words'
import { suggest, type Section, type Suggestion } from './lib/suggest'
import Manuscript from './manuscript'
import { useAttested } from './use-attested'
import Word from './word'
import styles from './coin.module.css'

const STORAGE = 'coin:text'
const SHOWN = 6 // suggestions at once

// Things that take focus or clicks of their own; anywhere else, a click
// leaves the caret in the manuscript.
const OWN_FOCUS = 'input, select, a[href], [contenteditable]'

type Span = { start: number; end: number; word: string }

// A few of each kind, then whatever is left, up to SHOWN in all.
function pick(sections: Section[]): Suggestion[] {
  const share = Math.ceil(SHOWN / Math.max(1, sections.length))
  const first = sections.map((s) => s.items.slice(0, share))
  const rest = sections.flatMap((s) => s.items.slice(share))
  return [...first.flat(), ...rest].slice(0, SHOWN)
}

export default function Editor() {
  const ref = useRef<HTMLTextAreaElement>(null)
  const page = useRef<HTMLElement>(null)
  const loaded = useRef(false)
  // Where to put the caret once the saved text is in: at its end.
  const restore = useRef<number | null>(null)
  const attested = useAttested()
  const [text, setText] = useState('')
  // The caret, or null when there's a selection or the manuscript isn't focused.
  const [caret, setCaret] = useState<number | null>(null)
  // The last word the caret was in: it stays on stage once you move past it.
  const [last, setLast] = useState<Span | null>(null)
  // The word whose suggestions were put away with esc, as it stood then.
  const [dismissed, setDismissed] = useState<Span | null>(null)
  const [selected, setSelected] = useState(0)

  // The text lives in this browser only, saved as you type. All of it in
  // lower case: a word in the making is not yet a name or a sentence.
  useEffect(() => {
    const saved = (localStorage.getItem(STORAGE) ?? '').toLowerCase()
    restore.current = saved.length
    setText(saved)
    loaded.current = true
  }, [])
  useEffect(() => {
    if (!loaded.current) return
    const timer = setTimeout(() => localStorage.setItem(STORAGE, text), 300)
    return () => clearTimeout(timer)
  }, [text])

  // Ready to type on arrival: focused, the caret after the last word.
  useEffect(() => {
    const el = ref.current
    // (Wait for the render that puts the saved text in.)
    if (restore.current === null || !el || el.value.length !== restore.current) return
    const end = restore.current
    restore.current = null
    el.focus({ preventScroll: true })
    el.setSelectionRange(end, end)
    el.scrollTop = el.scrollHeight
  }, [text])

  // Lower case as it goes in, through the browser's own editing so undo
  // still works: Shift, Caps Lock, a capitalizing keyboard, a paste.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const lower = (e: InputEvent) => {
      if (e.isComposing || (e.inputType !== 'insertText' && e.inputType !== 'insertFromPaste')) return
      const data = e.data ?? e.dataTransfer?.getData('text/plain') ?? null
      if (!data || data === data.toLowerCase()) return
      e.preventDefault()
      if (!document.execCommand('insertText', false, data.toLowerCase())) {
        el.setRangeText(data.toLowerCase(), el.selectionStart, el.selectionEnd, 'end')
        el.dispatchEvent(new Event('input', { bubbles: true }))
      }
    }
    // What an input method composed can't be changed until it's done.
    const composed = () => {
      if (el.value === el.value.toLowerCase()) return
      const [from, to] = [el.selectionStart, el.selectionEnd]
      el.value = el.value.toLowerCase()
      el.setSelectionRange(from, to)
      setText(el.value)
    }
    el.addEventListener('beforeinput', lower)
    el.addEventListener('compositionend', composed)
    return () => {
      el.removeEventListener('beforeinput', lower)
      el.removeEventListener('compositionend', composed)
    }
  }, [])

  // The manuscript keeps the focus. A click anywhere else on the page leaves
  // the caret where it was (desktop), a tap brings the keyboard back
  // (phone), and typing with nothing focused types into it.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const away = (t: EventTarget | null) => t !== el && !(t instanceof Element && t.closest(OWN_FOCUS))
    const hold = (e: MouseEvent) => {
      if (e.button === 0 && away(e.target)) e.preventDefault()
    }
    const tap = (e: MouseEvent) => {
      if (document.activeElement !== el && away(e.target) && !getSelection()?.toString()) el.focus({ preventScroll: true })
    }
    const key = (e: KeyboardEvent) => {
      if (document.activeElement === el || e.metaKey || e.ctrlKey || e.altKey) return
      if (document.activeElement instanceof Element && document.activeElement.closest(OWN_FOCUS)) return
      if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter') el.focus({ preventScroll: true })
    }
    document.addEventListener('mousedown', hold)
    document.addEventListener('click', tap)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('mousedown', hold)
      document.removeEventListener('click', tap)
      document.removeEventListener('keydown', key)
    }
  }, [])

  // A phone keyboard covers half the screen. While it is up, the page is
  // fitted to what remains, so the word stays in view above it.
  useEffect(() => {
    const vv = window.visualViewport
    const el = page.current
    if (!vv || !el) return
    let tallest = window.innerHeight
    let wide = window.innerWidth
    const fit = () => {
      if (window.innerWidth !== wide) [wide, tallest] = [window.innerWidth, window.innerHeight]
      tallest = Math.max(tallest, window.innerHeight)
      const up = Math.abs(vv.scale - 1) < 0.01 && tallest - vv.height > 150
      el.toggleAttribute('data-keyboard', up)
      if (up) {
        el.style.setProperty('--vvh', `${Math.round(vv.height)}px`)
        el.style.setProperty('--vvtop', `${Math.round(vv.offsetTop)}px`)
      } else {
        el.style.removeProperty('--vvh')
        el.style.removeProperty('--vvtop')
      }
    }
    fit()
    vv.addEventListener('resize', fit)
    vv.addEventListener('scroll', fit)
    return () => {
      vv.removeEventListener('resize', fit)
      vv.removeEventListener('scroll', fit)
    }
  }, [])

  const live = caret === null ? null : wordAt(text, caret)
  useEffect(() => {
    if (live) setLast(live)
  }, [live?.start, live?.word])
  const kept = !live && last && text.slice(last.start, last.end) === last.word ? last : null
  const subject = live ?? kept

  const word = subject?.word ?? ''
  const quiet = subject ? isQuiet(word) : false
  const analysis = useMemo(
    () => (!subject ? null : FUNCTION_WORDS.has(word) ? functionReading(word) : quiet ? null : read(word)),
    [word, quiet, !subject],
  )
  // Suggestions only for the word being typed, and not once put away (until
  // the word changes).
  const hidden = !!live && dismissed?.start === live.start && dismissed.word === live.word
  useEffect(() => {
    if (dismissed && !hidden) setDismissed(null)
  }, [hidden, dismissed])
  const options = useMemo(
    () => (live && !quiet && !hidden ? pick(suggest(word, read(word), attested)) : []),
    [word, !!live, quiet, attested, hidden],
  )
  const current = Math.min(selected, Math.max(options.length - 1, 0))
  const option = options[current] ?? null

  const optionsKey = options.map((o) => o.kind + o.label).join(' ')
  useEffect(() => setSelected(0), [optionsKey])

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

  const onChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget
    // Undo puts back what a suggestion replaced, selected; a caret after it
    // keeps the word on stage with its suggestions.
    const type = (e.nativeEvent as InputEvent).inputType
    if (type === 'historyUndo' || type === 'historyRedo') el.setSelectionRange(el.selectionEnd, el.selectionEnd)
    // Anything upper case that got past beforeinput (a drop, an
    // autocorrection): lowered here, at the cost of that step's undo.
    if (!(e.nativeEvent as InputEvent).isComposing && el.value !== el.value.toLowerCase()) {
      const [from, to] = [el.selectionStart, el.selectionEnd]
      el.value = el.value.toLowerCase()
      el.setSelectionRange(from, to)
    }
    setText(el.value)
    track()
  }

  // Replace [from, to) with `insert` through the browser's own editing, so
  // undo works, then put the caret at `caretAfter` (default: after it).
  const edit = (from: number, to: number, insert: string, caretAfter?: number) => {
    const el = ref.current
    if (!el) return
    el.focus()
    el.setSelectionRange(from, to)
    if (!document.execCommand('insertText', false, insert)) {
      el.setRangeText(insert, from, to, 'end')
      setText(el.value)
    }
    if (caretAfter !== undefined) el.setSelectionRange(caretAfter, caretAfter)
    track()
  }

  const choose = (index: number) => {
    const s = options[index]
    if (!s || !live) return
    if (s.kind === 'prefix') {
      edit(live.start, live.start, s.insert, live.end + s.insert.length)
      return
    }
    // Keep whatever of the end is already right, and change only the rest:
    // undo then takes back just the change.
    const from = live.end - s.replace
    const typed = text.slice(from, live.end)
    let same = 0
    while (same < typed.length && s.insert[same] === typed[same]) same++
    if (same === s.insert.length && same === typed.length) return
    edit(from + same, live.end, s.insert.slice(same))
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const n = options.length
    if (!live || n === 0) return
    if (e.key === 'Escape') {
      e.preventDefault()
      setDismissed(live)
    } else if (e.key === 'Tab' && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault()
      choose(current)
    } else if (e.altKey && ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault()
      const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : n - 1
      setSelected((current + step) % n)
    }
  }

  // What the word reads as, and whether it is a word yet: of the
  // suggestion while one is offered, else of the word itself.
  const reading = option ? option.reading : (analysis?.literal ?? null)
  const whole = !!analysis && !analysis.pending && !quiet && word.length >= 3
  const tier = option ? option.tier : whole && attested ? attested.tier(word) : undefined

  return (
    <main ref={page} className={styles.page}>
      <section className={styles.stage} aria-live="polite">
        <Word
          word={subject ? word : 'coin'}
          analysis={subject ? analysis : null}
          option={option}
          caret={live && caret !== null ? caret - live.start : null}
          attested={attested}
          hollow={!subject}
        />
        <p className={styles.gloss}>
          {reading && <span key={reading}>{reading}</span>}
          {tier === null && (
            <span key={`new${reading}`} className={styles.new}>
              new
            </span>
          )}
        </p>
        <Choices options={options} selected={current} onChoose={choose} onPreview={setSelected} />
      </section>

      <Manuscript
        ref={ref}
        value={text}
        mark={live}
        onChange={onChange}
        onKeyDown={onKeyDown}
        onFocus={track}
        onBlur={() => setCaret(null)}
        placeholder="begin a word"
        aria-label="Text"
        autoFocus
      />
    </main>
  )
}
