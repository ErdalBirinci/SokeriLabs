import { projects, toolPage } from '../data/projects'
import type { Versions } from '../lib/versions'

type Props = { versions: Versions }

const date = (value: string) =>
  new Date(`${value}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

/** The three tools whose repositories moved most recently, from the snapshot. */
export default function Latest({ versions }: Props) {
  const rows = projects
    .map((project) => ({ project, entry: versions[project.id] }))
    .filter((row) => typeof row.entry?.updated === 'string')
    .sort((a, b) => (a.entry.updated! < b.entry.updated! ? 1 : -1))
    .slice(0, 3)

  if (!rows.length) return null

  return (
    <div className="latest reveal">
      <div className="latest__head">
        <span className="latest__label">Recently updated</span>
        <span className="latest__note">From each repository's last push</span>
      </div>
      <ol className="latest__list">
        {rows.map(({ project, entry }) => (
          <li key={project.id}>
            <a href={toolPage(project.id)}>
              <span className="latest__name">{project.name}</span>
              <span className="latest__meta">
                {entry.version ? `v${entry.version}` : project.discipline}
                <span aria-hidden="true"> · </span>
                {date(entry.updated!)}
              </span>
            </a>
          </li>
        ))}
      </ol>
    </div>
  )
}
