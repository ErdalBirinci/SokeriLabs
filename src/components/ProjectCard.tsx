import { useState } from 'react'
import type { Project } from '../data/projects'
import { toolPage } from '../data/projects'
import { useCategoryLabels, useI18n } from '../i18n'

type Props = {
  project: Project
  focused: boolean
  version: string | null
  checked: string | null
  onOpen: (id: string) => void
}

const clock = (hour: number) =>
  `${String(Math.floor(hour)).padStart(2, '0')}:${hour % 1 ? '30' : '00'}`

export default function ProjectCard({ project, focused, version, checked, onOpen }: Props) {
  const { t, locale } = useI18n()
  const categoryLabels = useCategoryLabels()
  const [expanded, setExpanded] = useState(false)
  const moreId = `card-more-${project.id}`

  const warmGallery = () => {
    project.preview.slice(1).forEach((shot) => {
      const image = new Image()
      image.src = shot.src
    })
  }

  return (
    <article
      className={`card${focused ? ' is-focus' : ''}`}
      id={project.id}
      style={{ ['--accent' as string]: project.accent, ['--accent-soft' as string]: project.accentSoft }}
      onMouseEnter={warmGallery}
    >
      {/* Decorations only: the title below is the one control that opens the
          preview, and its ::after stretches over the whole card. */}
      <div className="card__media">
        <span className="card__media-frame">
          <img className="card__media-shot" src={project.preview[0]?.src} alt="" loading="lazy" decoding="async" />
        </span>
        <span className="card__media-shade" aria-hidden="true" />
        <span className="card__media-chip" aria-hidden="true">
          {project.preview.length === 1
            ? t('card.screen', { count: project.preview.length })
            : t('card.screens', { count: project.preview.length })}
        </span>
        <span className="card__media-cta" aria-hidden="true">
          {t('card.viewInterface')}
        </span>
      </div>

      <div className="card__body">
        <header className="card__head">
          <span className="card__index">{project.index}</span>
          <span className="card__discipline">
            {project.discipline}
            <span className="card__hour">{clock(project.moment.hour)}</span>
            {version ? (
              <span className="card__version" title={t('card.version', { version })}>
                v{version}
              </span>
            ) : null}
          </span>
        </header>

        <h3 className="card__title">
          <button type="button" className="card__open" onClick={() => onOpen(project.id)}>
            {project.name}
            <span className="sr-only">{t('card.openPreview')}</span>
          </button>
        </h3>
        <p className="card__tagline">{project.tagline}</p>
        {checked ? <p className="card__checked">{t('card.checked', { date: checked })}</p> : null}

        {/* The phone card stops at the tagline. These two actions keep the
            first screen useful, and Details opens the rest. */}
        <div className="card__quick">
          <button type="button" className="btn btn--primary card__quick-btn" onClick={() => onOpen(project.id)}>
            {t('card.preview')}
          </button>
          <a className="btn btn--ghost card__quick-btn" href={project.tryLink} target="_blank" rel="noreferrer">
            {t('card.tryIt')} <span aria-hidden="true">↗</span>
          </a>
        </div>
        <button
          type="button"
          className="card__details"
          aria-expanded={expanded}
          aria-controls={moreId}
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? t('card.hideDetails') : t('card.details')}
          <span aria-hidden="true">{expanded ? '↑' : '↓'}</span>
        </button>

        <div className={`card__more${expanded ? ' is-open' : ''}`} id={moreId}>
          <p className="card__platform">{project.platform}</p>
          <p className="card__needs">
            <span className="sr-only">{t('card.helpWith')}</span>
            {categoryLabels(project.categories).join(' · ')}
          </p>
          {/* Only the printed index sees this line: it carries the facts a page of
              cards cannot show once the screenshots and links are dropped. */}
          <p className="card__printonly">
            {t('card.printMeta', {
              moment: project.moment.note,
              platform: project.platform,
              storage: project.storage,
              leaves: project.leavesDevice,
              live: project.live,
            })}
          </p>
          <p className="card__desc">{project.description}</p>

          <ul className="card__features">
            {project.features.map((feature) => (
              <li key={feature}>
                <span className="card__bullet" aria-hidden="true" />
                {feature}
              </li>
            ))}
          </ul>

          <footer className="card__foot">
            <ul className="card__tags">
              {project.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
            <div className="card__links">
              <a className="card__link" href={project.tryLink} target="_blank" rel="noreferrer">
                {t('card.tryIt')} <span aria-hidden="true">↗</span>
              </a>
              <a className="card__link card__link--muted" href={project.repo} target="_blank" rel="noreferrer">
                GitHub <span aria-hidden="true">↗</span>
              </a>
              <a className="card__link card__link--muted" href={toolPage(project.id, locale)}>
                {t('card.page')} <span aria-hidden="true">→</span>
              </a>
            </div>
          </footer>
        </div>
      </div>
    </article>
  )
}
