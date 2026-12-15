import { useI18n, useProjects } from '../i18n'
import { legalPrefix, localeInfo } from '../i18n/locales'

export default function Footer() {
  const { t, locale } = useI18n()
  const projects = useProjects()
  const prefix = locale === 'en' ? '' : `${locale}/`
  // The four newer languages show the tools in their own words and the legal
  // documents in English, because an unreviewed translation of a disclaimer is
  // worse than a link to the reviewed one.
  const legal = legalPrefix(locale)
  const legalInEnglish = !localeInfo(locale).legal

  return (
    <footer className="footer">
      <div className="shell footer__grid">
        <div className="footer__brand">
          <a className="brand" href="#top">
            <span className="brand__mark" aria-hidden="true">
              <svg viewBox="0 0 64 64" width="26" height="26">
                <path className="brand__ring" d="M32 8 L52.78 20 L52.78 44 L32 56 L11.22 44 L11.22 20 Z" />
                <circle className="brand__dot" cx="32" cy="32" r="6.5" />
              </svg>
            </span>
            <span className="brand__word">Sokeri</span>
            <span className="brand__badge">Labs</span>
          </a>
          <p>{t('footer.tagline')}</p>
        </div>

        <div className="footer__projects">
          <span className="footer__col-title">{t('footer.tools')}</span>
          <ul>
            {projects.map((project) => (
              <li key={project.id}>
                <a href={project.live} target="_blank" rel="noreferrer">
                  {project.name}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="footer__meta">
          <span>© {new Date().getFullYear()} Sokeri Labs</span>
          <span>{t('footer.builtIn')}</span>
          <a href="https://github.com/ErdalBirinci/SokeriLabs/blob/main/LICENSE" target="_blank" rel="noreferrer">
            {t('footer.licence')}
          </a>
          <a href={`./${legal}disclaimer.html`}>{t('footer.disclaimer')}</a>
          <a href={`./${legal}privacy.html`}>{t('footer.privacy')}</a>
          <a href={`./${legal}accessibility.html`}>{t('footer.accessibility')}</a>
          <a href={`./${prefix}limits.html`}>{t('footer.limits')}</a>
          <a href={`${import.meta.env.BASE_URL}${prefix}tools/`}>{t('footer.allTools')}</a>
          <a href={`${import.meta.env.BASE_URL}${prefix}compare/`}>{t('footer.compare')}</a>
          <a href={`${import.meta.env.BASE_URL}${prefix}changelog/`}>{t('footer.changelog')}</a>
          {legalInEnglish ? <span className="footer__note">{t('footer.legalInEnglish')}</span> : null}
        </div>
      </div>

      <div className="shell footer__legal">
        <p>{t('footer.legal')}</p>
      </div>
    </footer>
  )
}
