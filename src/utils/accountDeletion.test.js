import test from 'node:test'
import assert from 'node:assert/strict'
import { isDeleteConfirmed, deleteAccountAndClear, DELETE_CONFIRM_WORD } from './accountDeletion.js'

function fakeStore(initial = {}) {
  const data = { ...initial }
  return {
    data,
    clear() { for (const k of Object.keys(data)) delete data[k] },
  }
}

test('isDeleteConfirmed: only the exact word (trimmed, case-insensitive) enables confirm', () => {
  assert.equal(DELETE_CONFIRM_WORD, 'DELETE')
  assert.equal(isDeleteConfirmed(''), false)
  assert.equal(isDeleteConfirmed('DELET'), false)
  assert.equal(isDeleteConfirmed('DELETE ME'), false)
  assert.equal(isDeleteConfirmed(undefined), false)
  assert.equal(isDeleteConfirmed('DELETE'), true)
  assert.equal(isDeleteConfirmed('  delete '), true)
})

test('deleteAccountAndClear: calls API once, then clears local and session storage', async () => {
  const local = fakeStore({ recallth_token: 't', exercise_analysis_1: 'text' })
  const session = fakeStore({ recallth_evidence_scores: '{}' })
  let calls = 0
  await deleteAccountAndClear({ deleteFn: async () => { calls++ }, localStore: local, sessionStore: session })
  assert.equal(calls, 1)
  assert.deepEqual(local.data, {})
  assert.deepEqual(session.data, {})
})

test('deleteAccountAndClear: on API failure rethrows and keeps storage so the user can retry', async () => {
  const local = fakeStore({ recallth_token: 't' })
  const session = fakeStore()
  await assert.rejects(
    deleteAccountAndClear({ deleteFn: async () => { throw new Error('retry later') }, localStore: local, sessionStore: session }),
    /retry later/,
  )
  assert.equal(local.data.recallth_token, 't')
})
