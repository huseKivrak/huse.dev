import type { Metadata } from 'next'
import Editor from './editor'

export const metadata: Metadata = {
  title: 'coin',
  description: 'A quiet editor for making words.',
}

export default function Coin() {
  return <Editor />
}
