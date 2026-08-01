import { lookupBundled } from './bundled'
import { fetchFromApi } from './api'
import { getWordByText, saveWord } from '../db/words'
import type { Word } from './types'

export type LookupResult = { status: 'found'; word: Word } | { status: 'not-found' }

/** Resolution order: bundled dictionary -> IndexedDB cache -> network -> persist result. */
export async function lookupWord(input: string): Promise<LookupResult> {
  const word = input.trim().toLowerCase()
  if (!word) return { status: 'not-found' }

  const bundled = await lookupBundled(word)
  if (bundled) {
    void saveWord(bundled)
    return { status: 'found', word: bundled }
  }

  const cached = await getWordByText(word)
  if (cached) {
    return {
      status: 'found',
      word: { word: cached.word, pos: cached.pos, defs: cached.defs, source: cached.source },
    }
  }

  const fromApi = await fetchFromApi(word)
  if (fromApi) {
    void saveWord(fromApi)
    return { status: 'found', word: fromApi }
  }

  return { status: 'not-found' }
}
