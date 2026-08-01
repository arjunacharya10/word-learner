import type { View } from './types'
import { lookupWord } from '../dictionary/lookup'
import { addEvent } from '../db/events'

function renderLine(html: string): HTMLElement {
  const line = document.createElement('div')
  line.className = 'scrollback-line'
  line.innerHTML = html
  return line
}

// Definitions come from external APIs (and the raw string is user-typed input) —
// escape before interpolating into innerHTML so neither can inject markup.
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function createLookupView(): View {
  const el = document.createElement('section')
  el.id = 'view-lookup'
  el.setAttribute('aria-label', 'Lookup')
  el.innerHTML = `
    <form id="lookup-form" autocomplete="off">
      <label for="lookup-input">$ lookup</label>
      <input id="lookup-input" name="word" type="text" placeholder="type a word, press enter" />
    </form>
    <div id="lookup-output" aria-live="polite"></div>
  `

  const input = el.querySelector<HTMLInputElement>('#lookup-input')!
  const form = el.querySelector<HTMLFormElement>('#lookup-form')!
  const output = el.querySelector<HTMLElement>('#lookup-output')!

  // Deliberately doesn't disable the input while a lookup is in flight: doing so
  // opened a window where fast follow-up keystrokes were silently dropped, which
  // is unacceptable in a keyboard-first app. Lookups are independent and render
  // in completion order, like a shell's async command output.
  async function handleLookup(raw: string): Promise<void> {
    const safeRaw = escapeHtml(raw)
    let result
    try {
      result = await lookupWord(raw)
    } catch {
      output.prepend(renderLine(`<p>&gt; ${safeRaw}: something went wrong, try again</p>`))
      return
    }

    if (result.status === 'found') {
      const { word, pos, defs, source } = result.word
      const defsHtml = defs.map((d) => `<li>${escapeHtml(d)}</li>`).join('')
      output.prepend(
        renderLine(
          `<p>&gt; <strong>${escapeHtml(word)}</strong>${pos ? ` <em>(${escapeHtml(pos)})</em>` : ''} <span class="tag">[${source}]</span></p><ol>${defsHtml}</ol>`,
        ),
      )
      void addEvent(word, 'lookup')
    } else {
      output.prepend(renderLine(`<p>&gt; ${safeRaw}: not found${navigator.onLine ? '' : ' (offline)'}</p>`))
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const raw = input.value.trim()
    if (!raw) return
    input.value = ''
    void handleLookup(raw)
  })

  return {
    el,
    onShow: () => input.focus(),
  }
}
