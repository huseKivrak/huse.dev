'use client'

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { caretRect } from './caret'
import Gloss from './gloss'
import { analyze, wordAt } from './lib/analyze'
import styles from './coin.module.css'

const STORAGE = 'coin:text'

const PLACEHOLDER = `Begin a word.

Tab takes a suggestion, alt ↑↓ picks another, esc hides the gloss.`

// Keep the case of what was typed: "Chr" completes to "Chron", "CHR" to "CHRON".
function matchCase(insert: string, typed: string, fromStart: boolean) {
  if (typed.length > 1 && typed === typed.toUpperCase()) return insert.toUpperCase()
  if (fromStart && typed[0] !== typed[0].toLowerCase()) return insert[0].toUpperCase() + insert.slice(1)
  return insert
}

export default function Editor() {
  const ref = useRef<HTMLTextAreaElement>(null)
  const loaded = useRef(false)
  const [text, setText] = useState('')
  // The caret, or null when there's a selection or the editor isn't focused.
  const [caret, setCaret] = useState<number | null>(null)
  // The word (by where it starts) whose gloss was put away with esc.
  const [dismissed, setDismissed] = useState<number | null>(null)
  const [selected, setSelected] = useState(0)
  const [anchor, setAnchor] = useState<ReturnType<typeof caretRect> | null>(null)
  const [layoutTick, setLayoutTick] = useState(0)

  // The text lives in this browser only, saved as you type.
  useEffect(() => {
    setText(localStorage.getItem(STORAGE) ?? '')
    loaded.current = true
  }, [])
  useEffect(() => {
    if (!loaded.current) return
    const timer = setTimeout(() => localStorage.setItem(STORAGE, text), 300)
    return () => clearTimeout(timer)
  }, [text])

  const word = caret === null ? null : wordAt(text, caret)
  const analysis = useMemo(() => (word ? analyze(word.word) : null), [word?.word])
  const shown = word && analysis && dismissed !== word.start ? analysis : null
  const options = shown?.options ?? []
  const current = Math.min(selected, Math.max(options.length - 1, 0))

  const optionsKey = options.map((o) => o.label).join(' ')
  useEffect(() => setSelected(0), [optionsKey])
  useEffect(() => {
    if (word?.start !== dismissed) setDismissed(null)
  }, [word?.start])

  // The gloss hangs from the start of the word, so it holds still while typing.
  useLayoutEffect(() => {
    if (!shown || !word || !ref.current) return setAnchor(null)
    setAnchor(caretRect(ref.current, word.start))
  }, [shown, word?.start, text, layoutTick])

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
    const relayout = () => setLayoutTick((t) => t + 1)
    follow()
    document.addEventListener('selectionchange', follow)
    el?.addEventListener('scroll', relayout)
    window.addEventListener('resize', relayout)
    return () => {
      document.removeEventListener('selectionchange', follow)
      el?.removeEventListener('scroll', relayout)
      window.removeEventListener('resize', relayout)
    }
  }, [])

  const choose = (index: number) => {
    const el = ref.current
    const option = options[index]
    if (!el || !word || !option) return
    const from = word.end - option.replace
    const insert = matchCase(option.insert, word.word, from === word.start)
    el.focus()
    el.setSelectionRange(from, word.end)
    // execCommand keeps the browser's own undo history; setRangeText is the fallback.
    if (!document.execCommand('insertText', false, insert)) {
      el.setRangeText(insert, from, word.end, 'end')
      setText(el.value)
      track()
    }
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!shown || !word) return
    if (e.key === 'Escape') {
      e.preventDefault()
      setDismissed(word.start)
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

  return (
    <main className={styles.page}>
      <textarea
        ref={ref}
        className={styles.paper}
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          track()
        }}
        onFocus={track}
        onBlur={() => setCaret(null)}
        onKeyDown={onKeyDown}
        placeholder={PLACEHOLDER}
        aria-label="Text"
        // The point is words that aren't in the dictionary yet.
        spellCheck={false}
        autoFocus
      />
      {shown && anchor && (
        <Gloss analysis={shown} anchor={anchor} selected={current} onChoose={choose} />
      )}
    </main>
  )
}
