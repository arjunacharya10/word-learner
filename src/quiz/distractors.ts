import { listAllWords } from '../db/words'
import { getRandomBundledWords } from '../dictionary/bundled'

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Prefers the user's other saved words; fills any shortfall from the bundled word list. */
export async function pickDistractors(correctWord: string, count = 3): Promise<string[]> {
  const saved = (await listAllWords()).map((w) => w.word).filter((w) => w !== correctWord)
  const fromSaved = shuffle(saved).slice(0, count)

  if (fromSaved.length < count) {
    const exclude = new Set([correctWord, ...saved])
    const fromBundle = await getRandomBundledWords(count - fromSaved.length, exclude)
    return [...fromSaved, ...fromBundle]
  }
  return fromSaved
}
