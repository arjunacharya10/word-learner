import { listAllWords } from '../db/words'
import { addEvent } from '../db/events'
import { pickDistractors, shuffle } from './distractors'

export interface QuizQuestion {
  correctWord: string
  def: string
  options: string[]
}

export async function buildQuestion(): Promise<QuizQuestion | null> {
  const words = await listAllWords()
  const candidates = words.filter((w) => w.defs[0])
  if (candidates.length === 0) return null

  const target = candidates[Math.floor(Math.random() * candidates.length)]
  const distractors = await pickDistractors(target.word, 3)
  const options = shuffle([target.word, ...distractors])
  if (options.length < 4) return null

  return { correctWord: target.word, def: target.defs[0], options }
}

export async function recordAnswer(word: string, correct: boolean): Promise<void> {
  await addEvent(word, correct ? 'quiz_correct' : 'quiz_incorrect')
}
