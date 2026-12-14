import { toolPage } from '../data/projects'
import { useI18n, useProjects } from '../i18n'
import { localeInfo } from '../i18n/locales'
import type { Versions } from '../lib/versions'

type Props = { versions: Versions }

const date = (value: string, locale: string) =>
  new Date(`${value}T12:00:00Z`).toLocaleDateString(localeInfo(locale).dateLocale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

/** The three tools whose repositories moved most recently, from the snapshot. */
export default function Latest({ versions }: Props) {
  const { t, locale } = useI18n()
  const projects = useProjects()

  const rows = projects
    .map((project) => ({ project, entry: versions[project.id] }))
    .filter((row) => typeof row.entry?.updated === 'string')
    .sort((a, b) => (a.entry.updated! < b.entry.updated! ? 1 : -1))
    .slice(0, 3)

  if (!rows.length) return null

  return (
    <div className="latest reveal">
      <div className="latest__head">
        <span className="latest__label">{t('latest.label')}</span>
        <span className="latest__note">{t('latest.note')}</span>
      </div>
      <ol className="latest__list">
        {rows.map(({ project, entry }) => (
          <li key={project.id}>
            <a href={toolPage(project.id, locale)}>
              <span className="latest__name">{project.name}</span>
              <span className="latest__meta">
                {entry.version ? `v${entry.version}` : project.discipline}
                <span aria-hidden="true"> · </span>
                {date(entry.updated!, locale)}
              </span>
            </a>
          </li>
        ))}
      </ol>
    </div>
  )
}
