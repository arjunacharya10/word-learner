import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const OUT_DIR = path.join(__dirname, '..', 'public', 'dictionary')

const FREQUENCY_LIST_URL =
  'https://raw.githubusercontent.com/first20hours/google-10000-english/master/google-10000-english-no-swears.txt'
const WORDSET_BASE_URL = 'https://raw.githubusercontent.com/wordset/wordset-dictionary/master/data'

// Skip the ~500 most frequent words (mostly function words like "the"/"of"/"and" —
// not useful to look up or quiz on), then take the next several thousand.
const FREQUENCY_RANGE_START = 500
const FREQUENCY_RANGE_END = 8000
const DEFS_PER_WORD = 2

interface WordsetMeaning {
  def: string
  speech_part?: string
}

interface WordsetEntry {
  word: string
  meanings: WordsetMeaning[]
}

interface TrimmedEntry {
  word: string
  pos: string | null
  defs: string[]
}

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`)
  return res.text()
}

async function fetchFrequencyList(): Promise<string[]> {
  const text = await fetchText(FREQUENCY_LIST_URL)
  return text
    .split('\n')
    .map((w) => w.trim().toLowerCase())
    .filter(Boolean)
    .slice(FREQUENCY_RANGE_START, FREQUENCY_RANGE_END)
}

/** Builds a lowercase-word -> entry map from all 26 wordset-dictionary letter files. */
async function fetchWordsetIndex(): Promise<Map<string, WordsetEntry>> {
  const letters = 'abcdefghijklmnopqrstuvwxyz'.split('')
  const index = new Map<string, WordsetEntry>()

  await Promise.all(
    letters.map(async (letter) => {
      const raw = await fetchText(`${WORDSET_BASE_URL}/${letter}.json`)
      const data = JSON.parse(raw) as Record<string, WordsetEntry>

      for (const entry of Object.values(data)) {
        // Only keep single alphabetic tokens — skip phrases ("a cappella"),
        // abbreviations with punctuation ("A.D."), etc.
        if (!/^[a-z]+$/i.test(entry.word)) continue
        const key = entry.word.toLowerCase()
        const existing = index.get(key)
        // Prefer the all-lowercase form when a word appears under multiple casings.
        if (!existing || entry.word === key) index.set(key, entry)
      }
    }),
  )

  return index
}

function trim(entry: WordsetEntry, word: string): TrimmedEntry {
  const defs = entry.meanings
    .map((m) => m.def)
    .filter(Boolean)
    .slice(0, DEFS_PER_WORD)
  const pos = entry.meanings.find((m) => m.speech_part)?.speech_part ?? null
  return { word, pos, defs }
}

async function main(): Promise<void> {
  console.log('Fetching frequency list...')
  const frequencyWords = await fetchFrequencyList()

  console.log('Fetching wordset-dictionary (26 letter files)...')
  const wordsetIndex = await fetchWordsetIndex()

  const byLetter = new Map<string, Record<string, Omit<TrimmedEntry, 'word'>>>()
  const allWords: string[] = []

  for (const word of frequencyWords) {
    const entry = wordsetIndex.get(word)
    if (!entry || entry.meanings.length === 0) continue

    const trimmed = trim(entry, word)
    if (trimmed.defs.length === 0) continue

    const letter = word[0]
    if (!byLetter.has(letter)) byLetter.set(letter, {})
    byLetter.get(letter)![word] = { pos: trimmed.pos, defs: trimmed.defs }
    allWords.push(word)
  }

  await mkdir(OUT_DIR, { recursive: true })

  for (const [letter, entries] of byLetter) {
    await writeFile(path.join(OUT_DIR, `${letter}.json`), JSON.stringify(entries))
  }
  await writeFile(path.join(OUT_DIR, 'index.json'), JSON.stringify(allWords))

  console.log(`Wrote ${allWords.length} words across ${byLetter.size} letter files to ${OUT_DIR}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
