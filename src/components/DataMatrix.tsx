import { useI18n, useProjects } from '../i18n'

export default function DataMatrix() {
  const { t } = useI18n()
  const projects = useProjects()

  return (
    <div className="matrix reveal">
      <div className="matrix__head">
        <h3>{t('matrix.title')}</h3>
        <p>{t('matrix.lede')}</p>
      </div>

      <ul className="matrix__rows">
        {projects.map((project) => (
          <li key={project.id} style={{ ['--accent' as string]: project.accent }}>
            <a href={`#${project.id}`}>
              <span className="matrix__name">
                <i aria-hidden="true" />
                {project.name}
              </span>
              <span className="matrix__store">{project.storage}</span>
              <span className={`matrix__badge${project.staysOnDevice ? ' is-no' : ''}`}>
                {project.staysOnDevice ? t('matrix.stays') : project.leavesDevice}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
