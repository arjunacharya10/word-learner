import { listUnsyncedWords, markWordsSynced, putRemoteWord } from '../db/words'
import { listUnsyncedEvents, markEventsSynced, putRemoteEvent } from '../db/events'
import { getSyncCursor, setSyncCursor } from '../db/syncMeta'
import { fetchAuthStatus } from '../auth/authStatus'
import { postSync, type SyncPushEvent, type SyncPushWord } from './api'
import type { StoredEvent, StoredWord } from '../db/schema'

const PERIODIC_INTERVAL_MS = 5 * 60 * 1000

export type SyncStatus = 'logged-out' | 'offline' | 'syncing' | 'synced' | 'error'

let syncInFlight = false
let listeners: Array<(status: SyncStatus) => void> = []

function setStatus(status: SyncStatus): void {
  listeners.forEach((fn) => fn(status))
}

export function onSyncStatusChange(fn: (status: SyncStatus) => void): void {
  listeners.push(fn)
}

function toPushWord(w: StoredWord): SyncPushWord {
  return {
    id: w.id,
    word: w.word,
    data: JSON.stringify({ pos: w.pos, defs: w.defs }),
    source: w.source,
    createdAt: w.createdAt,
  }
}

function toPushEvent(e: StoredEvent): SyncPushEvent {
  return { id: e.id, word: e.word, type: e.type, occurredAt: e.occurredAt, day: e.day }
}

/** Single entry point for all sync triggers (load/online/periodic), guarded so
 * they can never overlap or spam the endpoint. Failures are left for the next
 * trigger to retry — with a periodic timer and an `online` listener already in
 * place, that's a natural backoff without extra retry machinery. */
export async function requestSync(): Promise<void> {
  if (syncInFlight) return

  if (!navigator.onLine) {
    setStatus('offline')
    return
  }

  const auth = await fetchAuthStatus()
  if (!auth.loggedIn) {
    setStatus('logged-out')
    return
  }

  syncInFlight = true
  setStatus('syncing')
  try {
    const [unsyncedWords, unsyncedEvents, cursor] = await Promise.all([
      listUnsyncedWords(),
      listUnsyncedEvents(),
      getSyncCursor(),
    ])

    const res = await postSync(
      unsyncedWords.map(toPushWord),
      unsyncedEvents.map(toPushEvent),
      cursor.sinceWordSeq,
      cursor.sinceEventSeq,
    )
    if (!res) {
      setStatus('error')
      return
    }

    await markWordsSynced(unsyncedWords.map((w) => w.id))
    await markEventsSynced(unsyncedEvents.map((e) => e.id))

    for (const w of res.words) {
      const parsed = JSON.parse(w.data) as { pos: string | null; defs: string[] }
      await putRemoteWord({
        id: w.id,
        word: w.word,
        pos: parsed.pos,
        defs: parsed.defs,
        source: w.source as StoredWord['source'],
        createdAt: w.createdAt,
      })
    }
    for (const e of res.events) {
      await putRemoteEvent({
        id: e.id,
        word: e.word,
        type: e.type as StoredEvent['type'],
        occurredAt: e.occurredAt,
        day: e.day,
      })
    }

    await setSyncCursor({ sinceWordSeq: res.maxWordSeq, sinceEventSeq: res.maxEventSeq })
    setStatus('synced')
  } catch {
    setStatus('error')
  } finally {
    syncInFlight = false
  }
}

export function initSync(): void {
  void requestSync()
  window.addEventListener('online', () => void requestSync())
  setInterval(() => void requestSync(), PERIODIC_INTERVAL_MS)
}
