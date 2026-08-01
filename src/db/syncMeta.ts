import { getDB } from './schema'

const CURSOR_KEY = 'cursor'

export interface SyncCursor {
  sinceWordSeq: number
  sinceEventSeq: number
}

export async function getSyncCursor(): Promise<SyncCursor> {
  const db = await getDB()
  const rec = await db.get('syncMeta', CURSOR_KEY)
  return { sinceWordSeq: rec?.sinceWordSeq ?? 0, sinceEventSeq: rec?.sinceEventSeq ?? 0 }
}

export async function setSyncCursor(cursor: SyncCursor): Promise<void> {
  const db = await getDB()
  await db.put('syncMeta', { key: CURSOR_KEY, ...cursor })
}
