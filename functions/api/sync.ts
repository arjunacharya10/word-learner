interface Env {
  DB: D1Database
}

type SessionData = Record<string, unknown> & {
  githubId: number
}

interface WordPayload {
  id: string
  word: string
  data: string
  source: string
  createdAt: string
}

interface EventPayload {
  id: string
  word: string
  type: string
  occurredAt: string
  day: string
}

interface SyncRequestBody {
  words: WordPayload[]
  events: EventPayload[]
  sinceWordSeq: number
  sinceEventSeq: number
}

interface WordRow {
  id: string
  word: string
  data: string
  source: string
  createdAt: string
  server_seq: number
}

interface EventRow {
  id: string
  word: string
  type: string
  occurredAt: string
  day: string
  server_seq: number
}

export const onRequestPost: PagesFunction<Env, string, SessionData> = async (context) => {
  const githubId = context.data.githubId
  const body = await context.request.json<SyncRequestBody>()
  const db = context.env.DB

  // Words dedup on (github_id, word), not `id`: two devices can independently
  // save the same word before either has synced, generating different UUIDs for
  // what should end up as a single row — the word-text conflict is the one that
  // matters. Events have no such business key, so `id` is the right target there.
  const writes = [
    ...body.words.map((w) =>
      db
        .prepare(
          `INSERT INTO words (id, word, data, source, created_at, github_id) VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(github_id, word) DO NOTHING`,
        )
        .bind(w.id, w.word, w.data, w.source, w.createdAt, githubId),
    ),
    ...body.events.map((e) =>
      db
        .prepare(
          `INSERT INTO events (id, word, type, occurred_at, day, created_at, github_id) VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO NOTHING`,
        )
        .bind(e.id, e.word, e.type, e.occurredAt, e.day, e.occurredAt, githubId),
    ),
  ]
  if (writes.length > 0) await db.batch(writes)

  const wordsRes = await db
    .prepare(
      `SELECT id, word, data, source, created_at AS createdAt, server_seq
       FROM words WHERE github_id = ? AND server_seq > ? ORDER BY server_seq`,
    )
    .bind(githubId, body.sinceWordSeq)
    .all<WordRow>()

  const eventsRes = await db
    .prepare(
      `SELECT id, word, type, occurred_at AS occurredAt, day, server_seq
       FROM events WHERE github_id = ? AND server_seq > ? ORDER BY server_seq`,
    )
    .bind(githubId, body.sinceEventSeq)
    .all<EventRow>()

  const maxWordSeq = wordsRes.results.reduce((m, r) => Math.max(m, r.server_seq), body.sinceWordSeq)
  const maxEventSeq = eventsRes.results.reduce((m, r) => Math.max(m, r.server_seq), body.sinceEventSeq)

  return Response.json({
    words: wordsRes.results.map(({ server_seq: _seq, ...rest }) => rest),
    events: eventsRes.results.map(({ server_seq: _seq, ...rest }) => rest),
    maxWordSeq,
    maxEventSeq,
  })
}
