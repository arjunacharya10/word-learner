import { getDB, type StoredWord } from './schema'

export async function getWordByText(word: string): Promise<StoredWord | undefined> {
  const db = await getDB()
  return db.getFromIndex('words', 'byWord', word)
}

export async function saveWord(
  word: Pick<StoredWord, 'word' | 'pos' | 'defs' | 'source'>,
): Promise<StoredWord> {
  const db = await getDB()
  const existing = await getWordByText(word.word)
  if (existing) return existing

  const record: StoredWord = {
    ...word,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    synced: 0,
  }
  await db.put('words', record)
  return record
}

export async function listAllWords(): Promise<StoredWord[]> {
  const db = await getDB()
  return db.getAll('words')
}

export async function listUnsyncedWords(): Promise<StoredWord[]> {
  const db = await getDB()
  return db.getAllFromIndex('words', 'bySynced', 0)
}

export async function markWordsSynced(ids: string[]): Promise<void> {
  if (ids.length === 0) return
  const db = await getDB()
  const tx = db.transaction('words', 'readwrite')
  await Promise.all(
    ids.map(async (id) => {
      const rec = await tx.store.get(id)
      if (rec) await tx.store.put({ ...rec, synced: 1 })
    }),
  )
  await tx.done
}

/** Upserts a word pulled from the server. If a local unsynced row for the same
 * word text lost the server's dedup race (two devices saved it before either
 * synced), replace it with the server's canonical row rather than violating
 * the local `byWord` unique index. */
export async function putRemoteWord(word: Omit<StoredWord, 'synced'>): Promise<void> {
  const db = await getDB()
  const existing = await getWordByText(word.word)
  if (existing && existing.id !== word.id) {
    await db.delete('words', existing.id)
  }
  await db.put('words', { ...word, synced: 1 })
}
