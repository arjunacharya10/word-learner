import type { Word } from './types'

interface DefineResponse {
  found: boolean
  word?: string
  pos?: string | null
  defs?: string[]
}

/** Proxied through /dict/define (Cloudflare Pages Function) so the Wordnik API key
 * stays server-side and never ships to the client. */
export async function fetchFromApi(word: string): Promise<Word | null> {
  let res: Response
  try {
    res = await fetch(`/dict/define?word=${encodeURIComponent(word)}`)
  } catch {
    return null // offline or network error
  }
  if (!res.ok) return null

  const data = (await res.json()) as DefineResponse
  if (!data.found || !data.word || !data.defs || data.defs.length === 0) return null

  return {
    word: data.word,
    pos: data.pos ?? null,
    defs: data.defs,
    source: 'api',
  }
}
