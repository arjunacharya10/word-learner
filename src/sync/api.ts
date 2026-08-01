export interface SyncPushWord {
  id: string
  word: string
  data: string
  source: string
  createdAt: string
}

export interface SyncPushEvent {
  id: string
  word: string
  type: string
  occurredAt: string
  day: string
}

export interface SyncResponse {
  words: SyncPushWord[]
  events: SyncPushEvent[]
  maxWordSeq: number
  maxEventSeq: number
}

export async function postSync(
  words: SyncPushWord[],
  events: SyncPushEvent[],
  sinceWordSeq: number,
  sinceEventSeq: number,
): Promise<SyncResponse | null> {
  try {
    const res = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ words, events, sinceWordSeq, sinceEventSeq }),
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}
