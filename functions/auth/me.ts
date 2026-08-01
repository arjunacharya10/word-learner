import { parseCookie } from 'cookie'

interface Env {
  DB: D1Database
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const cookies = parseCookie(context.request.headers.get('Cookie') ?? '')
  const token = cookies.session
  if (!token) return Response.json({ loggedIn: false })

  const session = await context.env.DB.prepare(
    `SELECT sessions.expires_at AS expires_at, users.github_login AS login
     FROM sessions JOIN users ON users.github_id = sessions.github_id
     WHERE token = ?`,
  )
    .bind(token)
    .first<{ expires_at: string; login: string }>()

  if (!session || new Date(session.expires_at) < new Date()) {
    return Response.json({ loggedIn: false })
  }
  return Response.json({ loggedIn: true, login: session.login })
}
