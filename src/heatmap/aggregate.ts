import { listAllEvents } from '../db/events'

/** Maps YYYY-MM-DD (local day, as stored) -> number of events that day. */
export async function aggregateByDay(): Promise<Map<string, number>> {
  const events = await listAllEvents()
  const counts = new Map<string, number>()
  for (const e of events) {
    counts.set(e.day, (counts.get(e.day) ?? 0) + 1)
  }
  return counts
}
