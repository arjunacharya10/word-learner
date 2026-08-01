import { parseCookie } from 'cookie'

interface Env {
  DB: D1Database
}

type SessionData = Record<string, unknown> & {
  githubId: number
}

export const onRequest: PagesFunction<Env, string, SessionData> = async (context) => {
  const cookies = parseCookie(context.request.headers.get('Cookie') ?? '')
  const token = cookies.session
  if (!token) return new Response('unauthorized', { status: 401 })

  const session = await context.env.DB.prepare('SELECT github_id, expires_at FROM sessions WHERE token = ?')
    .bind(token)
    .first<{ github_id: number; expires_at: string }>()

  if (!session || new Date(session.expires_at) < new Date()) {
    return new Response('unauthorized', { status: 401 })
  }

  context.data.githubId = session.github_id
  return context.next()
}
