'use client'

import { useRef } from 'react'
import styles from './coin.module.css'

// The running text. A textarea can't style a range of itself, so the word
// being drafted is marked on an identical layer of text underneath it,
// scrolled in step.

type Props = Omit<React.ComponentProps<'textarea'>, 'value'> & {
  value: string
  mark: { start: number; end: number } | null
}

export default function Manuscript({ value, mark, onScroll, ...rest }: Props) {
  const under = useRef<HTMLDivElement>(null)
  return (
    <section className={styles.manuscript}>
      <div ref={under} className={styles.under} aria-hidden>
        {mark ? (
          <>
            {value.slice(0, mark.start)}
            <mark>{value.slice(mark.start, mark.end)}</mark>
            {value.slice(mark.end)}
          </>
        ) : (
          value
        )}
        {'\n'}
      </div>
      <textarea
        {...rest}
        className={styles.paper}
        value={value}
        onScroll={(e) => {
          if (under.current) under.current.scrollTop = e.currentTarget.scrollTop
          onScroll?.(e)
        }}
        // The point is words that aren't in the dictionary yet: no red
        // underlines, no autocorrect undoing a coinage, no capital at the
        // start, no predictions, and no grammar checker on top.
        spellCheck={false}
        autoCorrect="off"
        autoCapitalize="none"
        autoComplete="off"
        inputMode="text"
        enterKeyHint="enter"
        translate="no"
        {...{ writingsuggestions: 'false', 'data-gramm': 'false', 'data-gramm_editor': 'false', 'data-enable-grammarly': 'false' }}
      />
    </section>
  )
}
