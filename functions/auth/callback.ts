import { parseCookie, stringifySetCookie } from 'cookie'
import { CANONICAL_ORIGIN } from '../_canonicalOrigin'

interface Env {
  DB: D1Database
  GITHUB_CLIENT_ID: string
  GITHUB_CLIENT_SECRET: string
}

function randomToken(): string {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url)
  const code = url.searchParams.get('code')
  const state = url.searchParams.get('state')
  const cookies = parseCookie(context.request.headers.get('Cookie') ?? '')

  // CSRF check: the state we get back must match the one we set before redirecting to GitHub.
  if (!code || !state || state !== cookies.oauth_state) {
    return new Response('invalid oauth state', { status: 400 })
  }

  const redirectUri = `${CANONICAL_ORIGIN}/auth/callback`
  const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      client_id: context.env.GITHUB_CLIENT_ID,
      client_secret: context.env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: redirectUri,
    }),
  })
  const tokenData = await tokenRes.json<{ access_token?: string }>()
  if (!tokenData.access_token) {
    return new Response('github token exchange failed', { status: 400 })
  }

  const userRes = await fetch('https://api.github.com/user', {
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
      'User-Agent': 'word-learner',
      Accept: 'application/vnd.github+json',
    },
  })
  const user = await userRes.json<{ id?: number; login?: string }>()
  if (!user.id || !user.login) {
    return new Response('github user fetch failed', { status: 400 })
  }

  const now = new Date().toISOString()
  // Upsert so both first-time and returning users work, and a changed GitHub
  // username (login is mutable; id is not) stays in sync.
  await context.env.DB.prepare(
    `INSERT INTO users (github_id, github_login, created_at) VALUES (?, ?, ?)
     ON CONFLICT(github_id) DO UPDATE SET github_login = excluded.github_login`,
  )
    .bind(user.id, user.login, now)
    .run()

  const token = randomToken()
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
  await context.env.DB.prepare(
    'INSERT INTO sessions (token, github_id, created_at, expires_at) VALUES (?, ?, ?, ?)',
  )
    .bind(token, user.id, now, expiresAt)
    .run()

  const headers = new Headers({ Location: '/' })
  headers.append(
    'Set-Cookie',
    stringifySetCookie({
      name: 'session',
      value: token,
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60,
    }),
  )
  headers.append('Set-Cookie', stringifySetCookie({ name: 'oauth_state', value: '', path: '/', maxAge: 0 }))
  return new Response(null, { status: 302, headers })
}
