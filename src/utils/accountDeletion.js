// Pure logic for the "Delete account" flow (kept free of React so it is unit-testable).

export const DELETE_CONFIRM_WORD = 'DELETE'

export function isDeleteConfirmed(input) {
  return typeof input === 'string' && input.trim().toUpperCase() === DELETE_CONFIRM_WORD
}

// Calls the delete API once. Only after it succeeds are local/session storage wiped
// (token, email, cached health/analysis text, preferences). On failure the error is
// rethrown and nothing is cleared, so the account stays usable and the user can retry.
export async function deleteAccountAndClear({ deleteFn, localStore, sessionStore }) {
  await deleteFn()
  try { localStore.clear() } catch { /* ignore */ }
  try { sessionStore.clear() } catch { /* ignore */ }
}
