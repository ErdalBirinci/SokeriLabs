import { useEffect, useState } from 'react'
import type { Project } from '../data/projects'

type Props = {
  project: Project
  focused: boolean
  onOpen: (id: string) => void
}

export default function ProjectCard({ project, focused, onOpen }: Props) {
  // The hub is the only page that knows every tool, so it asks each one's own
  // status.json what is deployed. A missing or unreadable file simply means no
  // chip: the card must never depend on another repository being reachable.
  const [version, setVersion] = useState<string | null>(null)
  useEffect(() => {
    if (!project.statusJson) return
    let cancelled = false
    fetch(`${project.live}status.json`, { cache: 'no-cache' })
      .then((response) => (response.ok ? response.json() : null))
      .then((status) => {
        if (!cancelled && typeof status?.version === 'string') setVersion(status.version)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [project.live, project.statusJson])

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
      <button className="card__media" type="button" onClick={() => onOpen(project.id)}>
        {/* The name comes from the button's own text, so the visible chip stays part
            of it; an aria-label that replaced the text failed the accessible-name check. */}
        <span className="sr-only">Open {project.name} interface preview</span>
        <span className="card__media-frame">
          <img className="card__media-shot" src={project.preview[0]?.src} alt="" loading="lazy" decoding="async" />
        </span>
        <span className="card__media-shade" aria-hidden="true" />
        <span className="card__media-chip" aria-hidden="true">
          {project.preview.length} {project.preview.length === 1 ? 'screen' : 'screens'}
        </span>
        <span className="card__media-cta" aria-hidden="true">
          View interface
        </span>
      </button>

      <div className="card__body">
        <header className="card__head">
          <span className="card__index">{project.index}</span>
          <span className="card__discipline">
            {project.discipline}
            {version ? <span className="card__version">v{version}</span> : null}
          </span>
        </header>

        <h3 className="card__title">{project.name}</h3>
        <p className="card__tagline">{project.tagline}</p>
        <p className="card__platform">{project.platform}</p>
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
              Try it <span aria-hidden="true">↗</span>
            </a>
            <a className="card__link card__link--muted" href={project.repo} target="_blank" rel="noreferrer">
              GitHub <span aria-hidden="true">↗</span>
            </a>
          </div>
        </footer>
      </div>
    </article>
  )
}
