import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'
import { isDeleteConfirmed, deleteAccountAndClear, DELETE_CONFIRM_WORD } from '../utils/accountDeletion'

export default function DeleteAccountSection() {
  const { t } = useLanguage()
  const { clearAuth } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef(null)

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  function close() {
    if (busy) return
    setOpen(false)
    setTyped('')
    setError('')
  }

  async function handleDelete() {
    if (busy || !isDeleteConfirmed(typed)) return
    setBusy(true)
    setError('')
    try {
      await deleteAccountAndClear({
        deleteFn: () => api.auth.deleteAccount(),
        localStore: localStorage,
        sessionStore: sessionStorage,
      })
      clearAuth()
      navigate('/auth?mode=login', { replace: true })
    } catch {
      setError(t('deleteAccountError'))
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[11px] uppercase tracking-[0.08em] text-ink3 font-medium px-1">{t('deleteAccountTitle')}</p>
      <div className="bg-white border border-border rounded-[20px] p-5">
        <p className="text-[12px] text-ink3 mb-4">{t('deleteAccountSub')}</p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="w-full border-[1.5px] border-[#C0392B] text-[#C0392B] rounded-pill py-[11px] text-[13px] font-medium cursor-pointer hover:bg-[#C0392B]/5 transition-colors"
        >
          {t('deleteAccountButton')}
        </button>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-5"
          onKeyDown={(e) => { if (e.key === 'Escape') close() }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
            className="bg-white rounded-[20px] p-5 w-full max-w-[380px] flex flex-col gap-3"
          >
            <h2 id="delete-account-title" className="text-[16px] font-semibold text-ink">{t('deleteAccountTitle')}</h2>
            <p className="text-[13px] text-ink2">{t('deleteAccountWhat')}</p>
            <label htmlFor="delete-account-confirm" className="text-[13px] font-medium text-ink2">
              {t('deleteAccountTypePrompt')}
            </label>
            <input
              id="delete-account-confirm"
              ref={inputRef}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={DELETE_CONFIRM_WORD}
              autoComplete="off"
              autoCapitalize="characters"
              disabled={busy}
              className="border border-border rounded-[12px] px-4 py-3 text-[14px]"
            />
            {error && (
              <p role="alert" className="text-[13px] text-[#C05A28] bg-[#FDE8DE] border border-[#E8C4B0] rounded-[10px] px-4 py-3">
                {error}
              </p>
            )}
            <div className="flex gap-3 mt-1">
              <button
                type="button"
                onClick={close}
                disabled={busy}
                className="flex-1 border border-border rounded-pill py-[11px] text-[13px] cursor-pointer disabled:opacity-60"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={busy || !isDeleteConfirmed(typed)}
                className="flex-1 bg-[#C0392B] text-white rounded-pill py-[11px] text-[13px] font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {busy ? t('deleteAccountDeleting') : error ? t('deleteAccountRetry') : t('deleteAccountConfirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
