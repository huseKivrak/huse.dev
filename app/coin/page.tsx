import type { Metadata } from 'next'
// Bundled, not fetched from a font service; both cover polytonic Greek.
// Display: a high-contrast face with a width axis, so long words condense.
import '@fontsource-variable/noto-serif-display/wdth.css'
// Text: a Garamond with old-style figures.
import '@fontsource-variable/eb-garamond/wght.css'
import '@fontsource-variable/eb-garamond/wght-italic.css'
// Phoenician, for where a single letter came from.
import '@fontsource/noto-sans-phoenician/400.css'
import Editor from './editor'

export const metadata: Metadata = {
  title: 'coin',
  description: 'A lexicon in the making: an editor for drafting words.',
}

export default function Coin() {
  return <Editor />
}
