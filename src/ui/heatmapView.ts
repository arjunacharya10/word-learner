import type { View } from './types'
import { aggregateByDay } from '../heatmap/aggregate'
import { renderHeatmap } from '../heatmap/render'

export function createHeatmapView(): View {
  const el = document.createElement('section')
  el.id = 'view-heatmap'
  el.setAttribute('aria-label', 'Heatmap')
  el.innerHTML = `<div id="heatmap-container"></div>`

  const container = el.querySelector<HTMLElement>('#heatmap-container')!

  async function refresh(): Promise<void> {
    const counts = await aggregateByDay()
    const handle = renderHeatmap(container, counts)
    handle.focusInitial()
  }

  return {
    el,
    onShow: () => void refresh(),
  }
}
