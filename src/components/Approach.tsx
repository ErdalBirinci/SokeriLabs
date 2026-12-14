import { useDict, useI18n } from '../i18n'
import { RichLines } from '../i18n/Rich'

export default function Approach() {
  const { t, list } = useI18n()
  const dict = useDict()
  const principles = dict.approach.principles

  return (
    <section className="section approach" id="approach" data-num="06">
      <div className="shell">
        <div className="approach__head">
          <p className="eyebrow reveal">
            <span className="eyebrow__dot" aria-hidden="true" />
            {t('approach.eyebrow')}
          </p>
          <h2 className="h2 reveal">
            <RichLines lines={list('approach.title')} />
          </h2>
        </div>

        <ol className="principles">
          {principles.map((principle, index) => (
            <li className="principle reveal" key={principle.title}>
              <span className="principle__index">{String(index + 1).padStart(2, '0')}</span>
              <h3 className="principle__title">{principle.title}</h3>
              <p className="principle__body">{principle.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
