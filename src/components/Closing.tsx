import { useI18n, useProjects } from '../i18n'
import { RichLines } from '../i18n/Rich'
import { contact } from '../data/contact'
import Donate from './Donate'

export default function Closing() {
  const { t, list } = useI18n()
  const projects = useProjects()
  const mit = projects.filter((project) => project.licence === 'MIT').length
  const film = `${import.meta.env.BASE_URL}video/SokeriLabs-Brand-Film-120s.mp4`
  const subtitles = `${import.meta.env.BASE_URL}video/SokeriLabs-Brand-Film-120s.srt`

  return (
    <section className="closing" id="contact" data-num="07">
      <div className="shell">
        <div className="closing__panel reveal">
          <div className="closing__glow" aria-hidden="true" />
          <p className="eyebrow eyebrow--light">
            <span className="eyebrow__dot" aria-hidden="true" />
            {t('closing.eyebrow')}
          </p>

          <h2 className="closing__title">
            <RichLines lines={list('closing.title')} />
          </h2>

          <p className="closing__lede">{t('closing.lede', { count: projects.length })}</p>

          <div className="closing__actions">
            <Donate variant="closing" />
            {contact.email ? (
              <a className="btn btn--light" href={`mailto:${contact.email}`}>
                {t('closing.email')}
                <span aria-hidden="true">↗</span>
              </a>
            ) : null}
            <a className="btn btn--outline-light" href={contact.github} target="_blank" rel="noreferrer">
              GitHub
              <span aria-hidden="true">↗</span>
            </a>
            <a className="btn btn--outline-light" href={contact.linkedin} target="_blank" rel="noreferrer">
              LinkedIn
              <span aria-hidden="true">↗</span>
            </a>
          </div>

          <div className="closing__film reveal">
            <div className="closing__film-copy">
              <span className="closing__note-label">{t('film.label')}</span>
              <p>{t('film.body')}</p>
            </div>
            <div className="closing__film-links">
              <a className="btn btn--outline-light" href={film} target="_blank" rel="noreferrer">
                {t('film.watch')}
                <span aria-hidden="true">▶</span>
              </a>
              <a href={film} download>
                {t('film.download')}
              </a>
              <a href={subtitles} download>
                {t('film.subtitles')}
              </a>
              <a
                href="https://github.com/ErdalBirinci/SokeriLabs/blob/main/docs/video/BRAND-FILM.md"
                target="_blank"
                rel="noreferrer"
              >
                {t('film.notes')}
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>

          <div className="closing__notes">
            <div>
              <span className="closing__note-label">{t('closing.builtForLabel')}</span>
              <p>{t('closing.builtFor')}</p>
            </div>
            <div>
              <span className="closing__note-label">{t('closing.licenceLabel')}</span>
              <p>{t('closing.licence', { mit, count: projects.length })}</p>
            </div>
            <div>
              <span className="closing__note-label">{t('closing.notLabel')}</span>
              <p>{t('closing.not')}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
