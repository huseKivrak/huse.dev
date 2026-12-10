'use client'

import { useEffect, useState } from 'react'
import { index, type Attested } from './lib/attested'

// The word list is fetched once, after the page is up, and shared.
let loading: Promise<Attested> | null = null

export function useAttested(): Attested | null {
  const [attested, setAttested] = useState<Attested | null>(null)
  useEffect(() => {
    let live = true
    loading ??= fetch('/coin/attested.json')
      .then((r) => r.json())
      .then(index)
    loading.then((a) => live && setAttested(a)).catch(() => {})
    return () => {
      live = false
    }
  }, [])
  return attested
}
