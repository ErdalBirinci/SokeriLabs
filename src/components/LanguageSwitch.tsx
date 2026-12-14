import { useI18n } from '../i18n'
import { LOCALE_REGISTRY, localeInfo } from '../i18n/locales'

/**
 * One control, six languages. The selected value is the language you are
 * reading, written in its own language, so a visitor finds "Deutsch" without
 * reading English first. The accessible name carries that visible value, which
 * is what a screen reader announces and what the label-content rule asks for.
 */
export default function LanguageSwitch({ className }: { className?: string }) {
  const { locale, setLocale, busy, t } = useI18n()
  const current = localeInfo(locale)

  return (
    <span className={`lang${className ? ` ${className}` : ''}`}>
      <select
        value={locale}
        onChange={(event) => setLocale(event.target.value)}
        aria-busy={busy || undefined}
        aria-label={`${t('language.label')}: ${current.label}`}
        title={`${t('language.label')}: ${current.label}`}
        lang={current.htmlLang}
      >
        {LOCALE_REGISTRY.map((info) => (
          <option key={info.code} value={info.code} lang={info.htmlLang}>
            {info.label}
          </option>
        ))}
      </select>
    </span>
  )
}
