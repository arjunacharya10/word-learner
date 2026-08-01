const WEEKS = 52
const DAYS_PER_WEEK = 7

interface HeatmapDay {
  key: string
  date: Date
  count: number
}

function toDayKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function buildDays(counts: Map<string, number>): HeatmapDay[] {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const start = new Date(today)
  start.setDate(start.getDate() - (WEEKS * DAYS_PER_WEEK - 1))
  start.setDate(start.getDate() - start.getDay()) // back up to the preceding Sunday

  const days: HeatmapDay[] = []
  const cursor = new Date(start)
  while (cursor <= today) {
    const key = toDayKey(cursor)
    days.push({ key, date: new Date(cursor), count: counts.get(key) ?? 0 })
    cursor.setDate(cursor.getDate() + 1)
  }
  return days
}

function levelFor(count: number): number {
  if (count === 0) return 0
  if (count <= 1) return 1
  if (count <= 3) return 2
  if (count <= 6) return 3
  return 4
}

function formatLabel(day: HeatmapDay): string {
  const dateStr = day.date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
  const activity = day.count === 0 ? 'no activity' : `${day.count} ${day.count === 1 ? 'activity' : 'activities'}`
  return `${dateStr}: ${activity}`
}

export interface HeatmapHandle {
  focusInitial: () => void
}

/** Hand-rolled focusable-button grid (not a charting library) so every cell can carry
 * real keyboard focus via a roving-tabindex pattern — there's no mouse hover to rely on. */
export function renderHeatmap(container: HTMLElement, counts: Map<string, number>): HeatmapHandle {
  const days = buildDays(counts)
  container.innerHTML = ''

  const grid = document.createElement('div')
  grid.className = 'heatmap-grid'
  grid.setAttribute('role', 'grid')
  grid.setAttribute('aria-label', 'activity heatmap, past year')

  const liveRegion = document.createElement('div')
  liveRegion.className = 'sr-only'
  liveRegion.setAttribute('aria-live', 'polite')

  const todayKey = toDayKey(new Date())
  let initialIndex = days.findIndex((d) => d.key === todayKey)
  if (initialIndex === -1) initialIndex = days.length - 1

  const buttons: HTMLButtonElement[] = days.map((day, i) => {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = `heatmap-cell level-${levelFor(day.count)}`
    btn.tabIndex = i === initialIndex ? 0 : -1
    btn.setAttribute('aria-label', formatLabel(day))
    btn.addEventListener('focus', () => {
      liveRegion.textContent = formatLabel(day)
    })
    grid.appendChild(btn)
    return btn
  })

  grid.addEventListener('keydown', (e) => {
    const current = buttons.findIndex((b) => b.tabIndex === 0)
    if (current === -1) return

    const row = current % DAYS_PER_WEEK
    let next = current
    switch (e.key) {
      case 'ArrowUp':
        if (row > 0) next = current - 1
        break
      case 'ArrowDown':
        if (row < DAYS_PER_WEEK - 1 && current + 1 < buttons.length) next = current + 1
        break
      case 'ArrowLeft':
        if (current - DAYS_PER_WEEK >= 0) next = current - DAYS_PER_WEEK
        break
      case 'ArrowRight':
        if (current + DAYS_PER_WEEK < buttons.length) next = current + DAYS_PER_WEEK
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = buttons.length - 1
        break
      default:
        return
    }
    e.preventDefault()
    if (next === current) return
    buttons[current].tabIndex = -1
    buttons[next].tabIndex = 0
    buttons[next].focus()
  })

  container.append(grid, liveRegion)

  return {
    focusInitial: () => buttons[initialIndex]?.focus(),
  }
}
