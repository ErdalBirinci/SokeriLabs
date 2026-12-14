import { useEffect, useRef, useState } from 'react'
import { useI18n, useProjects } from '../i18n'
import { contact } from '../data/contact'
import { useTheme } from '../lib/useTheme'
import Donate from './Donate'
import LanguageSwitch from './LanguageSwitch'

// In the order the page reads: the idea, the finder, the tools.
const links = [
  { href: '#mission', key: 'nav.idea' },
  { href: '#finder', key: 'nav.finder' },
  { href: '#paths', key: 'nav.paths' },
  { href: '#projects', key: 'nav.tools' },
  { href: '#system', key: 'nav.privacy' },
  { href: '#approach', key: 'nav.principles' },
  { href: '#contact', key: 'nav.contact' },
]

export default function Nav() {
  const [scrolled, setScrolled] = useState(false)
  const [progress, setProgress] = useState(0)
  const [active, setActive] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const mobilePanel = useRef<HTMLElement>(null)
  const { theme, toggle } = useTheme()
  const { t } = useI18n()
  const projects = useProjects()

  useEffect(() => {
    if (!menuOpen) return
    const panel = mobilePanel.current
    if (!panel) return
    const items = Array.from(panel.querySelectorAll<HTMLElement>('a, button'))
    items[0]?.focus()

    const closeWithFocus = () => {
      setMenuOpen(false)
      window.requestAnimationFrame(() => menuButton.current?.focus())
    }

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeWithFocus()
        return
      }
      if (event.key !== 'Tab') return
      const focusables = [menuButton.current, ...items].filter(Boolean) as HTMLElement[]
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      if (!first || !last) return
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [menuOpen])

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24)
      const max = document.documentElement.scrollHeight - window.innerHeight
      setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return
    const sections = links
      .map((link) => document.getElementById(link.href.slice(1)))
      .filter((section): section is HTMLElement => Boolean(section))

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (visible) setActive(`#${visible.target.id}`)
      },
      { rootMargin: '-40% 0px -52% 0px', threshold: [0, 0.2, 0.5] },
    )

    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [])

  return (
    <header className={`nav${scrolled ? ' nav--solid' : ''}`}>
      <div className="nav__inner shell">
        <a className="brand" href="#top">
          <span className="brand__mark" aria-hidden="true">
            <svg viewBox="0 0 64 64" width="26" height="26">
              <path className="brand__ring" d="M32 8 L52.78 20 L52.78 44 L32 56 L11.22 44 L11.22 20 Z" />
              <circle className="brand__dot" cx="32" cy="32" r="6.5" />
            </svg>
          </span>
          <span className="brand__word">Sokeri</span>
          <span className="brand__badge">Labs</span>
          <span className="sr-only"> {t('nav.home')}</span>
        </a>

        <nav className="nav__links" aria-label={t('nav.sections')}>
          {links.map((link) => (
            <a key={link.href} href={link.href} className={active === link.href ? 'is-active' : undefined}>
              {t(link.key)}
            </a>
          ))}
        </nav>

        <div className="nav__actions">
          <LanguageSwitch />

          <button
            className="theme-toggle"
            type="button"
            onClick={toggle}
            aria-label={theme === 'light' ? t('nav.themeDark') : t('nav.themeLight')}
            title={theme === 'light' ? t('nav.themeDark') : t('nav.themeLight')}
          >
            {theme === 'light' ? (
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                <path
                  d="M20 14.5A8.5 8.5 0 0 1 9.5 4a7 7 0 1 0 10.5 10.5Z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
                <path
                  d="M12 2.6v2M12 19.4v2M2.6 12h2M19.4 12h2M5.4 5.4l1.4 1.4M17.2 17.2l1.4 1.4M18.6 5.4l-1.4 1.4M6.8 17.2l-1.4 1.4"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </button>

          <Donate variant="nav" />

          <a className="nav__cta" href="#projects">
            {t('nav.toolsCount', { count: projects.length })}
            <span aria-hidden="true">→</span>
          </a>

          <button
            ref={menuButton}
            className="nav__menu"
            type="button"
            aria-label={menuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
            aria-expanded={menuOpen}
            aria-controls="nav-mobile"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              {menuOpen ? (
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {menuOpen ? (
        <button
          type="button"
          className="nav__scrim"
          tabIndex={-1}
          aria-label={t('nav.closeMenu')}
          onClick={() => {
            setMenuOpen(false)
            menuButton.current?.focus()
          }}
        />
      ) : null}

      <nav
        ref={mobilePanel}
        id="nav-mobile"
        className="nav__mobile"
        aria-label={t('nav.sections')}
        hidden={!menuOpen}
      >
        {links.map((link) => (
          <a key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
            {t(link.key)}
            <span aria-hidden="true">↓</span>
          </a>
        ))}
        <a className="nav__mobile-cta" href="#projects" onClick={() => setMenuOpen(false)}>
          {t('nav.allTools', { count: projects.length })}
          <span aria-hidden="true">→</span>
        </a>
        <LanguageSwitch className="nav__mobile-lang" />
        {contact.donate ? (
          <a
            className="nav__mobile-donate"
            href={contact.donate}
            target="_blank"
            rel="noreferrer"
            onClick={() => setMenuOpen(false)}
          >
            {t('donate.label')}
            <span aria-hidden="true">
              <svg viewBox="0 0 24 24" width="15" height="15">
                <path d="M12 20.4 4.9 13.3a4.9 4.9 0 0 1 7-7l.1.1.1-.1a4.9 4.9 0 0 1 7 7Z" fill="currentColor" />
              </svg>
            </span>
            <span className="sr-only">{t('donate.note')}</span>
          </a>
        ) : null}
      </nav>

      <span className="nav__progress" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />
    </header>
  )
}
