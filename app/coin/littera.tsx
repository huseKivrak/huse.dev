'use client'

import { frequencyRank, letter, ordinal as position } from './lib/letters'
import { codePoint, ordinal, roman } from './lib/present'
import styles from './coin.module.css'

// One letter under study: its lineage from Phoenician through Greek, what
// it sounds like in English, how often it is used, and where it falls in
// the word. Set beside a short word, in the room the word leaves.

export default function Littera({ ch, word }: { ch: string; word: string }) {
  const l = letter(ch)
  if (!l) return null
  const lower = ch.toLowerCase()
  const n = position(lower)
  const at = [...word.toLowerCase()].flatMap((c, i) => (c === lower ? [i + 1] : []))
  const rank = frequencyRank(lower)
  return (
    <aside className={styles.littera} key={lower} aria-label={`the letter ${lower}`}>
      <p className={styles.litteraHead}>
        Littera <span>{roman(n).toLowerCase()} of xxvi</span>
      </p>
      <div className={styles.lineage}>
        {l.phoenician && (
          <>
            <figure>
              <span className={styles.phoenician}>{l.phoenician.glyph}</span>
              <figcaption>
                <span className={styles.abbr}>Phoen.</span> {l.phoenician.name}
                <i>‘{l.phoenician.meaning}’</i>
              </figcaption>
            </figure>
            <span className={styles.descent}>›</span>
          </>
        )}
        {l.greek && (
          <>
            <figure data-origin="grc">
              <span>{l.greek.glyph}</span>
              <figcaption>
                <span className={styles.abbr}>Gr.</span> {l.greek.name}
              </figcaption>
            </figure>
            <span className={styles.descent}>›</span>
          </>
        )}
        <figure data-origin="la">
          <span>
            {lower.toUpperCase()}
            {lower}
          </span>
          <figcaption>
            <span className={styles.abbr}>L.</span> & <span className={styles.abbr}>E.</span> {l.name}
          </figcaption>
        </figure>
      </div>
      {l.note && <p className={styles.litteraNote}>{l.note}.</p>}
      <dl className={styles.litteraFacts}>
        <dt>Sound</dt>
        <dd>
          {l.ipa.map((s) => `/${s}/`).join(' ')} <i>{l.sound}</i>
        </dd>
        <dt>Use</dt>
        <dd>
          <span className={styles.meter} aria-hidden>
            <span style={{ width: `${(l.frequency / 12.7) * 100}%` }} />
          </span>
          {l.frequency} % of letters, the {ordinal(rank)} commonest
        </dd>
        {at.length > 0 && (
          <>
            <dt>Here</dt>
            <dd>
              ×{at.length} in ‹{word.toLowerCase()}›, at {at.map((i) => String(i).padStart(2, '0')).join(', ')}
            </dd>
          </>
        )}
        <dt>Code</dt>
        <dd>{codePoint(ch)}</dd>
      </dl>
    </aside>
  )
}
