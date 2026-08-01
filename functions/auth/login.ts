import { stringifySetCookie } from 'cookie'
import { CANONICAL_ORIGIN } from '../_canonicalOrigin'

interface Env {
  GITHUB_CLIENT_ID: string
}

function randomState(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const state = randomState()
  const redirectUri = `${CANONICAL_ORIGIN}/auth/callback`

  const authorizeUrl = new URL('https://github.com/login/oauth/authorize')
  authorizeUrl.searchParams.set('client_id', context.env.GITHUB_CLIENT_ID)
  authorizeUrl.searchParams.set('redirect_uri', redirectUri)
  authorizeUrl.searchParams.set('scope', 'read:user')
  authorizeUrl.searchParams.set('state', state)

  const headers = new Headers({ Location: authorizeUrl.toString() })
  headers.append(
    'Set-Cookie',
    stringifySetCookie({
      name: 'oauth_state',
      value: state,
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 300,
    }),
  )
  return new Response(null, { status: 302, headers })
}
