// Browser storage keys that hold account or health data. These must not
// survive logout on a shared browser. Device preferences (language, units,
// widget positions, feature flags) are intentionally kept.
const EXACT_KEYS = new Set([
  'recallth_token',
  'recallth_email',
  'recallth_bloodwork_last_interpret',
  'recallth_ai_usage_log',
  'recallth_chat_rate',
  'recallth_evidence_scores',
])
const KEY_PREFIXES = ['exercise_analysis_', 'exercise_suggest_', 'exercise_progress_']

export function isUserDataKey(key) {
  return EXACT_KEYS.has(key) || KEY_PREFIXES.some(p => key.startsWith(p))
}

// Collect keys first: removing while iterating shifts indices.
export function clearUserData(storage) {
  try {
    if (!storage) return
    const keys = []
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i)
      if (k !== null && isUserDataKey(k)) keys.push(k)
    }
    keys.forEach(k => storage.removeItem(k))
  } catch { /* storage unavailable */ }
}
