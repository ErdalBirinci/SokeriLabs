import { useEffect, useState } from 'react'
import { useT } from '../i18n'

/**
 * The Stripe payment link sends a donor back to ?thanks=1 once the payment is
 * done, so this is the first thing they see. The parameter is read once and
 * then removed from the address bar: a reload should not repeat the message,
 * and a link a donor copies should not carry it.
 */
export default function Thanks() {
  const t = useT()
  const [shown, setShown] = useState(
    () => new URLSearchParams(window.location.search).get('thanks') === '1',
  )

  useEffect(() => {
    if (!shown) return
    const url = new URL(window.location.href)
    url.searchParams.delete('thanks')
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
  }, [shown])

  if (!shown) return null

  return (
    <aside className="thanks" role="status" aria-live="polite">
      <span className="thanks__heart" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="16" height="16">
          <path d="M12 20.4 4.9 13.3a4.9 4.9 0 0 1 7-7l.1.1.1-.1a4.9 4.9 0 0 1 7 7Z" fill="currentColor" />
        </svg>
      </span>
      <p>
        <strong>{t('notice.thanksTitle')}</strong> {t('notice.thanksBody')}
      </p>
      <button
        type="button"
        className="thanks__close"
        onClick={() => setShown(false)}
        aria-label={t('notice.thanksClose')}
      >
        <span aria-hidden="true">×</span>
      </button>
    </aside>
  )
}
