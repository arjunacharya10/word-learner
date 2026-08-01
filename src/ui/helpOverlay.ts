interface ShortcutEntry {
  keys: string
  description: string
}

const shortcuts: ShortcutEntry[] = [
  { keys: '1', description: 'go to lookup (when not typing, not mid-quiz)' },
  { keys: '2', description: 'go to quiz (when not typing, not mid-quiz)' },
  { keys: '3', description: 'go to heatmap (when not typing, not mid-quiz)' },
  { keys: '1-4', description: 'answer a quiz question (quiz view only)' },
  { keys: 'n', description: 'next quiz question, once answered' },
  { keys: 'Esc', description: 'clear a field, blur it, or leave the quiz' },
  { keys: '?', description: 'toggle this help screen' },
  { keys: 'arrows / Home / End', description: 'move around the heatmap grid' },
]

let overlayEl: HTMLElement | null = null
let lastFocused: HTMLElement | null = null

function build(): HTMLElement {
  const el = document.createElement('div')
  el.id = 'help-overlay'
  el.setAttribute('role', 'dialog')
  el.setAttribute('aria-modal', 'true')
  el.setAttribute('aria-labelledby', 'help-overlay-title')
  el.hidden = true

  const rows = shortcuts
    .map(
      (s) => `<tr><td class="help-keys">${s.keys}</td><td>${s.description}</td></tr>`,
    )
    .join('')

  el.innerHTML = `
    <div class="help-panel" tabindex="-1">
      <button type="button" class="help-close" aria-label="close help">&times;</button>
      <h2 id="help-overlay-title">$ man word-learner</h2>
      <table class="help-table">
        <tbody>${rows}</tbody>
      </table>
      <p class="help-hint">press ? or Esc, tap outside, or use the &times; to close</p>
    </div>
  `

  // Tapping the close button or the backdrop (but not the panel itself) closes the
  // overlay — on mobile there's no Esc key, so a keyboard shortcut alone traps you here.
  el.querySelector('.help-close')?.addEventListener('click', closeHelp)
  el.addEventListener('click', (e) => {
    if (e.target === el) closeHelp()
  })

  document.body.appendChild(el)
  return el
}

function getOverlay(): HTMLElement {
  if (!overlayEl) overlayEl = build()
  return overlayEl
}

export function isHelpOpen(): boolean {
  return !!overlayEl && !overlayEl.hidden
}

export function openHelp(): void {
  const el = getOverlay()
  if (!el.hidden) return
  lastFocused = document.activeElement as HTMLElement | null
  el.hidden = false
  el.querySelector<HTMLElement>('.help-panel')?.focus()
}

export function closeHelp(): void {
  const el = getOverlay()
  if (el.hidden) return
  el.hidden = true
  lastFocused?.focus()
  lastFocused = null
}

export function toggleHelp(): void {
  if (isHelpOpen()) closeHelp()
  else openHelp()
}
