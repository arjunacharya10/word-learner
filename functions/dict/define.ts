interface Env {
  WORDNIK_API_KEY: string
}

interface WordnikDefinition {
  text?: string
  partOfSpeech?: string
}

const DEFS_PER_WORD = 2

function stripMarkup(text: string): string {
  return text.replace(/<[^>]+>/g, '')
}

// Public, unauthenticated route (not under /api/*, which requires login) — dictionary
// lookups are core offline-first functionality, not a synced-account feature.
export const onRequestGet: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url)
  const word = url.searchParams.get('word')?.trim().toLowerCase()
  if (!word || !/^[a-z]+$/i.test(word)) {
    return Response.json({ found: false }, { status: 400 })
  }

  const apiUrl = new URL(`https://api.wordnik.com/v4/word.json/${encodeURIComponent(word)}/definitions`)
  apiUrl.searchParams.set('limit', '5')
  apiUrl.searchParams.set('includeRelated', 'false')
  apiUrl.searchParams.set('useCanonical', 'false')
  apiUrl.searchParams.set('includeTags', 'false')
  apiUrl.searchParams.set('api_key', context.env.WORDNIK_API_KEY)

  let res: Response
  try {
    res = await fetch(apiUrl.toString())
  } catch {
    return Response.json({ found: false })
  }
  if (!res.ok) {
    return Response.json({ found: false })
  }

  const entries = await res.json<WordnikDefinition[]>()
  const defs = entries
    .map((e) => e.text)
    .filter((t): t is string => !!t)
    .map(stripMarkup)
    .slice(0, DEFS_PER_WORD)

  if (defs.length === 0) return Response.json({ found: false })

  return Response.json(
    {
      found: true,
      word,
      pos: entries.find((e) => e.partOfSpeech)?.partOfSpeech ?? null,
      defs,
    },
    // Same word looked up by many users/devices should hit Wordnik once, not once per
    // lookup — helps stay under the free tier's rate limit.
    { headers: { 'Cache-Control': 'public, max-age=86400' } },
  )
}
