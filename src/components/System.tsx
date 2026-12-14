import { sitePage } from '../data/projects'
import { useDict, useI18n, useProjects } from '../i18n'
import { RichLines } from '../i18n/Rich'
import TIRChart from './TIRChart'
import DataMatrix from './DataMatrix'

export default function System() {
  const { t, list, locale } = useI18n()
  const dict = useDict()
  const projects = useProjects()
  const points = dict.system.points

  return (
    <section className="section system" id="system" data-num="05">
      <div className="shell">
        <div className="system__head">
          <div>
            <p className="eyebrow reveal">
              <span className="eyebrow__dot" aria-hidden="true" />
              {t('system.eyebrow')}
            </p>
            <h2 className="h2 reveal">
              <RichLines
                lines={list('system.title').map((line) =>
                  line.replace(/\{count\}/g, String(projects.length)),
                )}
              />
            </h2>
          </div>
          <p className="system__lede reveal">{t('system.lede')}</p>
        </div>

        <div className="system__grid">
          <ul className="system__points">
            {points.map((point, index) => (
              <li className="reveal" key={point.title}>
                <span className="system__num">0{index + 1}</span>
                <div>
                  <h3>{point.title}</h3>
                  <p>{point.body}</p>
                </div>
              </li>
            ))}
          </ul>

          <DataMatrix />
        </div>

        <p className="system__limits reveal">
          {t('system.limitsPrefix')}{' '}
          <a href={sitePage('limits.html', locale)}>{t('system.limitsLink')}</a>
        </p>

        <div className="demo reveal">
          <div className="demo__head">
            <p className="eyebrow">
              <span className="eyebrow__dot" aria-hidden="true" />
              {t('system.demoEyebrow')}
            </p>
            <h3 className="demo__title">{t('system.demoTitle')}</h3>
            <p className="demo__lede">{t('system.demoLede')}</p>
          </div>
          <TIRChart />
        </div>
      </div>
    </section>
  )
}
