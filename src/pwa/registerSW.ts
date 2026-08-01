import { registerSW } from 'virtual:pwa-register'

function showToast(message: string, actionLabel: string, onAction?: () => void): void {
  const toast = document.createElement('div')
  toast.className = 'pwa-toast'

  const text = document.createElement('span')
  text.textContent = message
  toast.appendChild(text)

  const btn = document.createElement('button')
  btn.type = 'button'
  btn.textContent = actionLabel
  btn.addEventListener('click', () => {
    onAction?.()
    toast.remove()
  })
  toast.appendChild(btn)

  document.body.appendChild(toast)
  if (!onAction) setTimeout(() => toast.remove(), 4000)
}

export function initServiceWorker(): void {
  // 'prompt' (not 'autoUpdate'): an app used mid-quiz shouldn't silently reload
  // out from under the user.
  const updateSW = registerSW({
    onNeedRefresh() {
      showToast('update available', 'reload', () => void updateSW(true))
    },
    onOfflineReady() {
      showToast('ready to work offline', 'ok')
    },
  })
}
