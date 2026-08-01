import type { Word } from './types'

type LetterFile = Record<string, { pos: string | null; defs: string[] }>

const letterCache = new Map<string, Promise<LetterFile>>()
let indexCache: Promise<string[]> | null = null

function loadLetter(letter: string): Promise<LetterFile> {
  let promise = letterCache.get(letter)
  if (!promise) {
    promise = fetch(`/dictionary/${letter}.json`)
      .then((res) => (res.ok ? res.json() : {}))
      .catch(() => {
        // Don't poison the cache with a failed fetch (e.g. offline before the
        // service worker has precached this file) — let the next call retry.
        letterCache.delete(letter)
        return {}
      })
    letterCache.set(letter, promise)
  }
  return promise
}

function loadIndex(): Promise<string[]> {
  if (!indexCache) {
    indexCache = fetch('/dictionary/index.json')
      .then((res) => (res.ok ? res.json() : []))
      .catch(() => {
        indexCache = null
        return []
      })
  }
  return indexCache
}

export async function lookupBundled(word: string): Promise<Word | null> {
  const normalized = word.trim().toLowerCase()
  if (!/^[a-z]+$/.test(normalized)) return null

  const entries = await loadLetter(normalized[0])
  const entry = entries[normalized]
  if (!entry) return null

  return { word: normalized, pos: entry.pos, defs: entry.defs, source: 'bundled' }
}

/** Random sample of bundled words, excluding anything in `exclude`. */
export async function getRandomBundledWords(count: number, exclude: Set<string>): Promise<string[]> {
  const all = await loadIndex()
  const pool = all.filter((w) => !exclude.has(w))

  const picked: string[] = []
  const usedIndexes = new Set<number>()
  while (picked.length < count && usedIndexes.size < pool.length) {
    const i = Math.floor(Math.random() * pool.length)
    if (usedIndexes.has(i)) continue
    usedIndexes.add(i)
    picked.push(pool[i])
  }
  return picked
}
