import { useLanguage } from '../context/LanguageContext'

// Same URL the mobile app opens (settings.tsx); overridable per environment.
const PRIVACY_URL = import.meta.env.VITE_PRIVACY_URL ?? 'https://recallth.app/privacy'

export default function PrivacyLink() {
  const { t } = useLanguage()
  return (
    <p className="text-center text-[12px] text-ink3">
      {t('privacyAiNote')}{' '}
      <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer" className="text-orange font-medium underline">
        {t('privacyPolicy')}
      </a>
    </p>
  )
}
