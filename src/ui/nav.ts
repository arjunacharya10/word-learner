import type { View, ViewName } from './types'

export class ViewManager {
  private views = new Map<ViewName, View>()
  private current: ViewName | null = null

  register(name: ViewName, view: View): void {
    this.views.set(name, view)
  }

  show(name: ViewName): void {
    const target = this.views.get(name)
    if (!target) return

    for (const [n, v] of this.views) {
      v.el.hidden = n !== name
    }
    this.current = name

    document.querySelectorAll<HTMLElement>('[data-nav-item]').forEach((el) => {
      const isCurrent = el.dataset.navItem === name
      el.setAttribute('aria-current', isCurrent ? 'true' : 'false')
    })

    target.onShow?.()
  }

  getCurrent(): ViewName | null {
    return this.current
  }

  isCurrentCapturingNumberKeys(): boolean {
    if (!this.current) return false
    return this.views.get(this.current)?.capturesNumberKeys?.() ?? false
  }
}
