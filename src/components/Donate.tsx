import { useT } from '../i18n'
import { contact } from '../data/contact'

type Variant = 'nav' | 'hero' | 'closing'

/**
 * The one loud control on the page. It is a plain link to a Stripe payment
 * page: no Stripe script is loaded, no preconnect is made and nothing leaves
 * the browser until the button is clicked, so the hub still makes no
 * third-party request of its own.
 */
export default function Donate({ variant }: { variant: Variant }) {
  const t = useT()
  if (!contact.donate) return null

  return (
    <a
      className={`donate donate--${variant}`}
      href={contact.donate}
      target="_blank"
      rel="noreferrer"
      data-donate={variant}
    >
      <span className="donate__heart" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="15" height="15">
          <path d="M12 20.4 4.9 13.3a4.9 4.9 0 0 1 7-7l.1.1.1-.1a4.9 4.9 0 0 1 7 7Z" fill="currentColor" />
        </svg>
      </span>
      <span>{t('donate.label')}</span>
      <span className="sr-only">{t('donate.note')}</span>
    </a>
  )
}
