import 'terminal.css/dist/terminal.css'
import './style.css'
import { ViewManager } from './ui/nav'
import { registerGlobalKeys } from './ui/keys'
import { toggleHelp } from './ui/helpOverlay'
import { createLookupView } from './ui/lookupView'
import { createQuizView } from './ui/quizView'
import { createHeatmapView } from './ui/heatmapView'
import { initServiceWorker } from './pwa/registerSW'
import { fetchAuthStatus } from './auth/authStatus'
import { initSync, onSyncStatusChange, type SyncStatus } from './sync/syncManager'
import type { ViewName } from './ui/types'

const app = document.querySelector<HTMLDivElement>('#app')!

app.innerHTML = `
  <header>
    <h1>word-learner<span class="cursor">_</span></h1>
    <nav aria-label="views">
      <button type="button" data-nav-item="lookup" data-goto="lookup">[1] lookup</button>
      <button type="button" data-nav-item="quiz" data-goto="quiz">[2] quiz</button>
      <button type="button" data-nav-item="heatmap" data-goto="heatmap">[3] heatmap</button>
      <button type="button" data-goto-help>[?] help</button>
    </nav>
    <div id="auth-status"></div>
    <div id="sync-status" aria-live="polite"></div>
  </header>
  <main id="view-root"></main>
`

async function renderAuthStatus(): Promise<void> {
  const el = app.querySelector<HTMLElement>('#auth-status')!
  const state = await fetchAuthStatus()
  el.innerHTML = state.loggedIn
    ? `<span>${state.login}</span> <a href="/auth/logout">[logout]</a>`
    : `<a href="/auth/login">[sync: login with github]</a>`
}
void renderAuthStatus()

const SYNC_STATUS_LABEL: Record<SyncStatus, string> = {
  'logged-out': '',
  offline: 'sync: offline',
  syncing: 'sync: syncing…',
  synced: 'sync: up to date',
  error: 'sync: failed, will retry',
}
onSyncStatusChange((status) => {
  const el = app.querySelector<HTMLElement>('#sync-status')!
  el.textContent = SYNC_STATUS_LABEL[status]
})

const nav = new ViewManager()
const lookup = createLookupView()
const quiz = createQuizView()
const heatmap = createHeatmapView()

app.querySelector<HTMLElement>('#view-root')!.append(lookup.el, quiz.el, heatmap.el)

nav.register('lookup', lookup)
nav.register('quiz', quiz)
nav.register('heatmap', heatmap)

app.querySelectorAll<HTMLButtonElement>('[data-goto]').forEach((btn) => {
  btn.addEventListener('click', () => nav.show(btn.dataset.goto as ViewName))
})
app.querySelector<HTMLButtonElement>('[data-goto-help]')!.addEventListener('click', toggleHelp)

registerGlobalKeys(nav)
nav.show('lookup')
initServiceWorker()
initSync()
