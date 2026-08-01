import { openDB, type DBSchema, type IDBPDatabase } from 'idb'

export interface StoredWord {
  id: string
  word: string
  pos: string | null
  defs: string[]
  source: 'bundled' | 'api' | 'manual'
  createdAt: string
  synced: 0 | 1
}

export type EventType = 'lookup' | 'quiz_correct' | 'quiz_incorrect'

export interface StoredEvent {
  id: string
  word: string
  type: EventType
  occurredAt: string
  /** YYYY-MM-DD in the device's local timezone — never recomputed from occurredAt. */
  day: string
  synced: 0 | 1
}

export interface SyncMeta {
  key: string
  sinceWordSeq: number
  sinceEventSeq: number
}

interface WordLearnerDB extends DBSchema {
  words: {
    key: string
    value: StoredWord
    indexes: { byWord: string; bySynced: number }
  }
  events: {
    key: string
    value: StoredEvent
    indexes: { byDay: string; bySynced: number }
  }
  syncMeta: {
    key: string
    value: SyncMeta
  }
}

let dbPromise: Promise<IDBPDatabase<WordLearnerDB>> | null = null

export function getDB(): Promise<IDBPDatabase<WordLearnerDB>> {
  if (!dbPromise) {
    dbPromise = openDB<WordLearnerDB>('word-learner', 1, {
      upgrade(db) {
        const words = db.createObjectStore('words', { keyPath: 'id' })
        words.createIndex('byWord', 'word', { unique: true })
        words.createIndex('bySynced', 'synced')

        const events = db.createObjectStore('events', { keyPath: 'id' })
        events.createIndex('byDay', 'day')
        events.createIndex('bySynced', 'synced')

        db.createObjectStore('syncMeta', { keyPath: 'key' })
      },
    })
  }
  return dbPromise
}
