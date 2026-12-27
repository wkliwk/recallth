import test from 'node:test'
import assert from 'node:assert/strict'
import { isAuthCredentialPath, createSessionGuard, SESSION_EXPIRED_URL } from './sessionExpiry.js'

function setup({ token = 'tok-1', pathname = '/home' } = {}) {
  const calls = { cleared: 0, redirected: [], aborted: [] }
  const state = { token }
  const guard = createSessionGuard({
    getToken: () => state.token,
    clearSession: () => { calls.cleared++; state.token = null },
    redirect: url => calls.redirected.push(url),
    getPathname: () => pathname,
  })
  const controller = id => ({ abort: () => calls.aborted.push(id) })
  return { guard, calls, state, controller }
}

test('isAuthCredentialPath: only credential endpoints are exempt', () => {
  for (const p of ['/auth/login', '/auth/register', '/auth/google', '/auth/forgot-password', '/auth/reset-password']) {
    assert.equal(isAuthCredentialPath(p), true, p)
  }
  for (const p of ['/auth/me', '/auth/set-password', '/cabinet', '/auth/login-history']) {
    assert.equal(isAuthCredentialPath(p), false, p)
  }
  assert.equal(isAuthCredentialPath('/auth/login?x=1'), true)
})

test('401 on an authenticated call clears session, aborts pending, redirects once', () => {
  const { guard, calls, controller } = setup()
  const a = controller('a'), b = controller('b')
  guard.track(a); guard.track(b)
  assert.equal(guard.handle401({ path: '/cabinet', sentToken: 'tok-1', source: a }), true)
  assert.equal(calls.cleared, 1)
  assert.deepEqual(calls.aborted, ['b'])
  assert.deepEqual(calls.redirected, [SESSION_EXPIRED_URL])
})

test('concurrent 401s only handle once', () => {
  const { guard, calls } = setup()
  guard.handle401({ path: '/cabinet', sentToken: 'tok-1' })
  guard.handle401({ path: '/chat', sentToken: 'tok-1' })
  assert.equal(calls.cleared, 1)
  assert.equal(calls.redirected.length, 1)
})

test('401 from login/register is ignored (wrong password keeps normal error)', () => {
  const { guard, calls } = setup({ token: null })
  assert.equal(guard.handle401({ path: '/auth/login', sentToken: null }), false)
  assert.equal(guard.handle401({ path: '/auth/register', sentToken: 'tok-1' }), false)
  assert.equal(calls.cleared, 0)
  assert.equal(calls.redirected.length, 0)
})

test('401 for a request sent without a token (guest) is ignored', () => {
  const { guard, calls } = setup({ token: null })
  assert.equal(guard.handle401({ path: '/public/thing', sentToken: null }), false)
  assert.equal(calls.cleared, 0)
})

test('stale 401 from an old token does not log out a newer session', () => {
  const { guard, calls, state } = setup()
  state.token = 'tok-2'
  assert.equal(guard.handle401({ path: '/cabinet', sentToken: 'tok-1' }), false)
  assert.equal(calls.cleared, 0)
})

test('already on /auth: clears session but does not redirect (no loop)', () => {
  const { guard, calls } = setup({ pathname: '/auth' })
  assert.equal(guard.handle401({ path: '/auth/me', sentToken: 'tok-1' }), true)
  assert.equal(calls.cleared, 1)
  assert.equal(calls.redirected.length, 0)
})

test('untrack removes finished requests from the abort set', () => {
  const { guard, calls, controller } = setup()
  const a = controller('a'), b = controller('b')
  guard.track(a); guard.track(b); guard.untrack(a)
  guard.handle401({ path: '/cabinet', sentToken: 'tok-1', source: b })
  assert.deepEqual(calls.aborted, [])
})

test('guard re-arms after a new login', () => {
  const { guard, calls, state } = setup({ pathname: '/auth' })
  guard.handle401({ path: '/auth/me', sentToken: 'tok-1' })
  state.token = 'tok-9'
  assert.equal(guard.handle401({ path: '/cabinet', sentToken: 'tok-9' }), true)
  assert.equal(calls.cleared, 2)
})
