import Donate from './Donate'
import { useI18n, useProjects } from '../i18n'
import { RichLines } from '../i18n/Rich'

type Props = { onSelect: (id: string) => void; onOpen: (id: string) => void }

const stillFiles = ['jet-1.webp', 'synth-live.webp', 'cycle-1.webp']
const stillNames = ['SokeriJet', 'SokeriSynth', 'SokeriCycle']

export default function Hero({ onSelect, onOpen }: Props) {
  const { t, list } = useI18n()
  const projects = useProjects()
  const captions = list('hero.stills')

  const meta = [
    { value: String(projects.length).padStart(2, '0'), label: t('hero.metaTools') },
    { value: '00', label: t('hero.metaAccounts') },
    { value: '00', label: t('hero.metaServers') },
    { value: 'MIT', label: t('hero.metaLicence') },
  ]

  const stills = stillFiles.map((file, index) => ({
    file,
    label: stillNames[index],
    caption: captions[index] ?? '',
  }))

  return (
    <section className="hero" id="top">
      <div className="hero__backdrop" aria-hidden="true" />
      <div className="hero__inner shell">
        <div className="hero__copy">
          <p className="eyebrow">
            <span className="eyebrow__dot" aria-hidden="true" />
            {t('hero.eyebrow')}
          </p>

          <h1 className="hero__title">
            <RichLines lines={list('hero.title')} />
          </h1>

          <p className="hero__lede">{t('hero.lede', { count: projects.length })}</p>

          <div className="hero__actions">
            <a className="btn btn--primary" href="#projects">
              {t('hero.seeAll')}
              <span aria-hidden="true">↓</span>
            </a>
            <a className="btn btn--ghost" href="#finder">
              {t('hero.find')}
            </a>
            <Donate variant="hero" />
          </div>

          <p className="hero__note">{t('hero.note')}</p>

          <dl className="hero__meta">
            {meta.map((item) => (
              <div className="hero__meta-item" key={item.label}>
                <dt>{item.label}</dt>
                <dd>{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="hero__stage" aria-label={t('hero.stage')}>
          {stills.map((still, index) => (
            <button
              key={still.label}
              type="button"
              className={`still still--${index + 1}`}
              onClick={() => onOpen(projects.find((project) => project.name === still.label)?.id ?? 'sokerijet')}
            >
              <span className="sr-only">{t('hero.preview')}</span>
              <span className="still__frame">
                <img src={`${import.meta.env.BASE_URL}preview/${still.file}`} alt="" loading="eager" decoding="async" />
              </span>
              <span className="still__label">
                <strong>{still.label}</strong>
                <span>{still.caption}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="hero__strip">
        <div className="hero__strip-inner shell">
          {projects.map((project) => (
            <a key={project.id} href={`#${project.id}`} className="hero__strip-item">
              <i aria-hidden="true" style={{ background: project.accent }} />
              {project.name}
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
