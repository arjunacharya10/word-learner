import { parseCookie, stringifySetCookie } from 'cookie'

interface Env {
  DB: D1Database
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const cookies = parseCookie(context.request.headers.get('Cookie') ?? '')
  const token = cookies.session
  if (token) {
    await context.env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run()
  }

  const headers = new Headers({ Location: '/' })
  headers.append('Set-Cookie', stringifySetCookie({ name: 'session', value: '', path: '/', maxAge: 0 }))
  return new Response(null, { status: 302, headers })
}
