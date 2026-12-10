import type { Metadata } from 'next'
// Bundled, not fetched from a font service: all three cover polytonic Greek.
// Display: a high-contrast face with a width axis, so long words condense.
import '@fontsource-variable/noto-serif-display/wdth.css'
import '@fontsource-variable/noto-serif-display/wdth-italic.css'
// Text: a scholarly Garamond with real small capitals and old-style figures.
import '@fontsource-variable/eb-garamond/wght.css'
import '@fontsource-variable/eb-garamond/wght-italic.css'
// The instrument readouts.
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/500.css'
// Phoenician, for the letters' ancestors.
import '@fontsource/noto-sans-phoenician/400.css'
import Editor from './editor'

export const metadata: Metadata = {
  title: 'coin',
  description: 'A lexicon in the making: an editor for drafting words.',
}

export default function Coin() {
  return <Editor />
}
