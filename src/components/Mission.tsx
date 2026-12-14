import { useDict, useI18n, useProjects } from '../i18n'
import { RichLines } from '../i18n/Rich'

export default function Mission() {
  const { t, list } = useI18n()
  const dict = useDict()
  const projects = useProjects()
  const mit = projects.filter((project) => project.licence === 'MIT').length
  const pillars = dict.mission.pillars

  return (
    <section className="section mission" id="mission" data-num="01">
      <div className="shell">
        <div className="mission__head">
          <p className="eyebrow reveal">
            <span className="eyebrow__dot" aria-hidden="true" />
            {t('mission.eyebrow')}
          </p>

          <h2 className="h2 reveal">
            <RichLines lines={list('mission.title')} />
          </h2>

          <div className="mission__copy reveal">
            {list('mission.body').map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </div>

        <div className="mission__pillars">
          {pillars.map((pillar, index) => (
            <article className="pillar reveal" key={pillar.title} style={{ transitionDelay: `${index * 80}ms` }}>
              <span className="pillar__index">0{index + 1}</span>
              <h3>{pillar.title}</h3>
              <p>
                {pillar.body
                  .replace(/\{count\}/g, String(projects.length))
                  .replace(/\{mit\}/g, String(mit))}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
