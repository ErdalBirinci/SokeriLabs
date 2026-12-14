import Donate from './Donate'
import { projects } from '../data/projects'

const meta = [
  { value: String(projects.length).padStart(2, '0'), label: 'Tools' },
  { value: '00', label: 'Accounts' },
  { value: '00', label: 'Own servers' },
  { value: 'MIT', label: 'Licence' },
]

type Props = { onSelect: (id: string) => void; onOpen: (id: string) => void }

const stills = [
  { file: 'jet-1.webp', label: 'SokeriJet', caption: 'A basal ladder across nine time zones' },
  { file: 'synth-live.webp', label: 'SokeriSynth', caption: 'The trend, as a quiet musical line' },
  { file: 'cycle-1.webp', label: 'SokeriCycle', caption: 'The days your insulin need rises' },
]

export default function Hero({ onSelect, onOpen }: Props) {
  return (
    <section className="hero" id="top">
      <div className="hero__backdrop" aria-hidden="true" />
      <div className="hero__inner shell">
        <div className="hero__copy">
          <p className="eyebrow">
            <span className="eyebrow__dot" aria-hidden="true" />
            Independent · type 1 diabetes · no backend
          </p>

          <h1 className="hero__title">
            Small tools for type&nbsp;1.
            <br />
            Not one of them
            <br />
            phones <em>home</em>.
          </h1>

          <p className="hero__lede">
            {projects.length} small, explainable tools for the decisions type 1 diabetes makes you repeat
            every day: behind the wheel, on a flight, three hours after dinner, at 3 a.m. on a sick day.
            No accounts, nothing uploaded — not one of them has a server of its own to upload to.
          </p>

          <div className="hero__actions">
            <a className="btn btn--primary" href="#projects">
              See every tool
              <span aria-hidden="true">↓</span>
            </a>
            <a className="btn btn--ghost" href="#finder">
              Find your tool
            </a>
            <Donate variant="hero" />
          </div>

          <p className="hero__note">
            A donation keeps the tools free and without a backend. One payment, by card, through
            Stripe.
          </p>

          <dl className="hero__meta">
            {meta.map((item) => (
              <div className="hero__meta-item" key={item.label}>
                <dt>{item.label}</dt>
                <dd>{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="hero__stage" aria-label="Screens from three of the tools">
          {stills.map((still, index) => (
            <button
              key={still.label}
              type="button"
              className={`still still--${index + 1}`}
              onClick={() => onOpen(projects.find((project) => project.name === still.label)?.id ?? 'sokerijet')}
            >
              <span className="sr-only">Preview </span>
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
