import { getDB, type EventType, type StoredEvent } from './schema'

function localDay(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export async function addEvent(word: string, type: EventType): Promise<StoredEvent> {
  const db = await getDB()
  const now = new Date()
  const record: StoredEvent = {
    id: crypto.randomUUID(),
    word,
    type,
    occurredAt: now.toISOString(),
    day: localDay(now),
    synced: 0,
  }
  await db.put('events', record)
  return record
}

export async function listAllEvents(): Promise<StoredEvent[]> {
  const db = await getDB()
  return db.getAll('events')
}

export async function listUnsyncedEvents(): Promise<StoredEvent[]> {
  const db = await getDB()
  return db.getAllFromIndex('events', 'bySynced', 0)
}

export async function markEventsSynced(ids: string[]): Promise<void> {
  if (ids.length === 0) return
  const db = await getDB()
  const tx = db.transaction('events', 'readwrite')
  await Promise.all(
    ids.map(async (id) => {
      const rec = await tx.store.get(id)
      if (rec) await tx.store.put({ ...rec, synced: 1 })
    }),
  )
  await tx.done
}

/** Events have no business-level uniqueness beyond `id`, so a straight upsert is fine. */
export async function putRemoteEvent(event: Omit<StoredEvent, 'synced'>): Promise<void> {
  const db = await getDB()
  await db.put('events', { ...event, synced: 1 })
}
