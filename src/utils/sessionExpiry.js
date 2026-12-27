// Forced-logout handling for 401 responses (expired token, deleted or reset account).

export const SESSION_EXPIRED_URL = '/auth?mode=login&expired=1'

// Endpoints where a 401 means "bad credentials", not "session expired".
const CREDENTIAL_PATHS = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/google',
  '/auth/forgot-password',
  '/auth/reset-password',
])

export function isAuthCredentialPath(path) {
  const clean = String(path).split('?')[0]
  return CREDENTIAL_PATHS.has(clean)
}

export function createSessionGuard({ getToken, clearSession, redirect, getPathname }) {
  const pending = new Set()
  let handled = false

  return {
    track: controller => { pending.add(controller) },
    untrack: controller => { pending.delete(controller) },
    // Returns true when this call expired the session.
    handle401({ path, sentToken, source }) {
      // A new login (token present again) re-arms the guard.
      if (handled) {
        if (getToken()) handled = false
        else return false
      }
      if (isAuthCredentialPath(path)) return false
      // Guests (no token sent) and stale responses from a previous login are not session expiry.
      if (!sentToken || sentToken !== getToken()) return false
      handled = true
      clearSession()
      for (const c of [...pending]) {
        if (c !== source) c.abort()
      }
      pending.clear()
      // Already on the login screen: do not navigate again (loop guard).
      if (!String(getPathname()).startsWith('/auth')) redirect(SESSION_EXPIRED_URL)
      return true
    },
  }
}
