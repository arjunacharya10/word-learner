export interface AuthState {
  loggedIn: boolean
  login?: string
}

export async function fetchAuthStatus(): Promise<AuthState> {
  try {
    const res = await fetch('/auth/me')
    if (!res.ok) return { loggedIn: false }
    return await res.json()
  } catch {
    return { loggedIn: false }
  }
}
