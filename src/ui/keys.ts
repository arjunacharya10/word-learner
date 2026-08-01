import { tinykeys } from 'tinykeys'
import type { ViewManager } from './nav'
import { closeHelp, isHelpOpen, toggleHelp } from './helpOverlay'

function isTypingContext(): boolean {
  const el = document.activeElement
  if (!el) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || (el as HTMLElement).isContentEditable
}

/**
 * Esc is the general "step back" key: close help, else clear/blur a focused text
 * field, else (if the quiz view has taken over the number row for answering)
 * leave the quiz back to lookup.
 */
function handleEscape(nav: ViewManager): void {
  if (isHelpOpen()) {
    closeHelp()
    return
  }

  const el = document.activeElement as HTMLInputElement | null
  if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) {
    if (el.value) {
      el.value = ''
      el.dispatchEvent(new Event('input', { bubbles: true }))
    } else {
      el.blur()
    }
    return
  }

  if (nav.getCurrent() === 'quiz') nav.show('lookup')
}

export function registerGlobalKeys(nav: ViewManager): () => void {
  return tinykeys(
    window,
    {
      // preventDefault matters here: these handlers can move focus into a text
      // input (via a view's onShow), and if we don't suppress the keydown's
      // default action, Chrome inserts the pressed character into that newly
      // focused input as a side effect of the mid-keydown focus change.
      //
      // Also skipped while the current view is capturing the number row (e.g. a
      // quiz question is on screen and 1-4 are answer keys, not nav shortcuts).
      // Esc is the way back out in that state (see handleEscape).
      '1': (event) => {
        if (isTypingContext() || nav.isCurrentCapturingNumberKeys()) return
        event.preventDefault()
        nav.show('lookup')
      },
      '2': (event) => {
        if (isTypingContext() || nav.isCurrentCapturingNumberKeys()) return
        event.preventDefault()
        nav.show('quiz')
      },
      '3': (event) => {
        if (isTypingContext() || nav.isCurrentCapturingNumberKeys()) return
        event.preventDefault()
        nav.show('heatmap')
      },
      '?': () => toggleHelp(),
      Escape: () => handleEscape(nav),
    },
    // tinykeys' default `ignore` silently drops every keydown whose target is a form
    // field when bound to window — that would block "?" and Escape while the lookup
    // input is focused, which is the view's default state. We gate per-binding instead.
    { ignore: () => false },
  )
}
