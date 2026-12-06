import { projects } from '../data/projects'
import ProjectCard from './ProjectCard'

type Props = {
  focusId: string | null
  onOpen: (id: string) => void
}

export default function Projects({ focusId, onOpen }: Props) {
  const firstMoment = projects[0].discipline

  return (
    <section className="section projects" id="projects" data-num="03">
      <div className="shell">
        <div className="projects__head">
          <div>
            <p className="eyebrow reveal">
              <span className="eyebrow__dot" aria-hidden="true" />
              03 — The tools
            </p>
            <h2 className="h2 reveal">
              {projects.length} small tools, each owning
              <br />
              <em>one</em> moment.
            </h2>
          </div>
          <div className="projects__intro reveal">
            <p>
              Independently useful, deliberately small — from a cockpit and a toolbar to a time-zone
              ladder, a sick-day check, a cycle map and a lock screen that speaks for you. Open any card
              to look inside.
            </p>
            <span className="projects__count">
              <strong>{String(projects.length).padStart(2, '0')}</strong> tools · from {firstMoment.toLowerCase()} to
              rescue
            </span>
          </div>
        </div>

        <div className="projects__grid">
          {projects.map((project) => (
            <ProjectCard
              project={project}
              key={project.id}
              focused={focusId === project.id}
              onOpen={onOpen}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
