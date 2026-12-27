import test from 'node:test'
import assert from 'node:assert/strict'
import { isUserDataKey, clearUserData } from './sessionData.js'

function fakeStorage(initial) {
  const map = new Map(Object.entries(initial))
  return {
    get length() { return map.size },
    key: i => [...map.keys()][i] ?? null,
    getItem: k => (map.has(k) ? map.get(k) : null),
    removeItem: k => { map.delete(k) },
    keys: () => [...map.keys()],
  }
}

test('isUserDataKey: matches account and health data keys', () => {
  for (const k of [
    'recallth_token', 'recallth_email',
    'exercise_analysis_abc', 'exercise_suggest_abc', 'exercise_progress_abc',
    'recallth_bloodwork_last_interpret', 'recallth_ai_usage_log', 'recallth_chat_rate',
    'recallth_evidence_scores',
  ]) assert.equal(isUserDataKey(k), true, k)
})

test('isUserDataKey: keeps device preferences', () => {
  for (const k of [
    'recallth_language', 'recallth_weight_unit', 'recallth_chat_width', 'recallth_fab_pos',
    'nutrition_log_metric', 'ff_NUTRITION_V2', 'unrelated',
  ]) assert.equal(isUserDataKey(k), false, k)
})

test('clearUserData removes only user data keys', () => {
  const s = fakeStorage({
    recallth_token: 't', recallth_email: 'e', exercise_analysis_1: 'text',
    recallth_language: 'en', recallth_weight_unit: 'kg',
  })
  clearUserData(s)
  assert.deepEqual(s.keys().sort(), ['recallth_language', 'recallth_weight_unit'])
})

test('clearUserData tolerates missing or throwing storage', () => {
  assert.doesNotThrow(() => clearUserData(null))
  assert.doesNotThrow(() => clearUserData({ get length() { throw new Error('denied') } }))
})
