import type { View } from './types'
import { buildQuestion, recordAnswer, type QuizQuestion } from '../quiz/quizEngine'

export function createQuizView(): View {
  const el = document.createElement('section')
  el.id = 'view-quiz'
  el.setAttribute('aria-label', 'Quiz')
  el.tabIndex = -1

  let current: QuizQuestion | null = null
  let answered = false

  function renderEmpty(): void {
    el.innerHTML = `<p class="placeholder">quiz coming soon — look up a few words first to unlock it.</p>`
  }

  function renderQuestion(q: QuizQuestion): void {
    answered = false
    el.innerHTML = `
      <p class="quiz-def">$ definition: ${q.def}</p>
      <div class="quiz-options" role="group" aria-label="answer choices">
        ${q.options
          .map((opt, i) => `<button type="button" class="quiz-option" data-word="${opt}">[${i + 1}] ${opt}</button>`)
          .join('')}
      </div>
      <p class="quiz-feedback" aria-live="polite"></p>
      <button type="button" class="quiz-next" hidden>[n] next word &rarr;</button>
    `
    el.querySelectorAll<HTMLButtonElement>('.quiz-option').forEach((btn) => {
      btn.addEventListener('click', () => selectOption(btn.dataset.word!))
    })
    el.querySelector('.quiz-next')?.addEventListener('click', () => void loadQuestion())
    el.querySelector<HTMLButtonElement>('.quiz-option')?.focus()
  }

  async function loadQuestion(): Promise<void> {
    current = await buildQuestion()
    if (!current) {
      renderEmpty()
      return
    }
    renderQuestion(current)
  }

  function selectOption(word: string): void {
    if (!current || answered) return
    answered = true
    const correct = word === current.correctWord

    el.querySelectorAll<HTMLButtonElement>('.quiz-option').forEach((btn) => {
      btn.disabled = true
      if (btn.dataset.word === current!.correctWord) btn.classList.add('correct')
      else if (btn.dataset.word === word) btn.classList.add('incorrect')
    })

    const feedback = el.querySelector<HTMLElement>('.quiz-feedback')!
    feedback.textContent = correct ? 'correct!' : `not quite — it was "${current.correctWord}"`

    const nextBtn = el.querySelector<HTMLButtonElement>('.quiz-next')!
    nextBtn.hidden = false
    nextBtn.focus()

    void recordAnswer(current.correctWord, correct)
  }

  el.addEventListener('keydown', (e) => {
    if (!current) return
    if (!answered && /^[1-4]$/.test(e.key)) {
      const idx = Number(e.key) - 1
      const word = current.options[idx]
      if (word) {
        e.preventDefault()
        selectOption(word)
      }
    } else if (answered && e.key === 'n') {
      e.preventDefault()
      void loadQuestion()
    }
  })

  return {
    el,
    onShow: () => void loadQuestion(),
    capturesNumberKeys: () => current !== null,
  }
}
