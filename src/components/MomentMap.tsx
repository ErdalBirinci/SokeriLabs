import { projects } from '../data/projects'

const BAND_HOURS = 4

const bands = [
  { start: 0, label: 'Night' },
  { start: 4, label: 'Dawn' },
  { start: 8, label: 'Morning' },
  { start: 12, label: 'Midday' },
  { start: 16, label: 'Evening' },
  { start: 20, label: 'Late' },
]

const clock = (hour: number) => {
  const whole = Math.floor(hour)
  return `${String(whole).padStart(2, '0')}:${hour % 1 ? '30' : '00'}`
}

const range = (hour: number) => `${String(hour).padStart(2, '0')}–${String(hour + BAND_HOURS).padStart(2, '0')}`

type Props = { onOpen: (id: string) => void }

/**
 * The site's claim is that each tool owns one moment of the day, so the page
 * shows that claim instead of only saying it: six four-hour bands, and every
 * tool placed at the hour it is for.
 */
export default function MomentMap({ onOpen }: Props) {
  const day = bands.map((band) => ({
    ...band,
    end: band.start + BAND_HOURS,
    tools: projects
      .filter((project) => project.moment.hour >= band.start && project.moment.hour < band.start + BAND_HOURS)
      .sort((a, b) => a.moment.hour - b.moment.hour),
  }))

  return (
    <div className="days reveal" aria-labelledby="days-title">
      <div className="days__head">
        <h3 id="days-title">A day, in the order it happens</h3>
        <p>
          Six bands, one ordinary day. Each tool is placed at the hour it is built for — open one to see the
          interface.
        </p>
      </div>

      <div className="days__ruler" aria-hidden="true">
        {[0, 4, 8, 12, 16, 20, 24].map((hour) => (
          <span key={hour}>{String(hour).padStart(2, '0')}:00</span>
        ))}
      </div>

      <ol className="days__bands">
        {day.map((band) => (
          <li className="dayband" key={band.start}>
            <span className="dayband__hours">{range(band.start)}</span>
            <span className="dayband__label">{band.label}</span>
            <ul className="dayband__tools">
              {band.tools.map((project) => (
                <li key={project.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(project.id)}
                    style={{ ['--accent' as string]: project.accent }}
                  >
                    <span className="dayband__time">{clock(project.moment.hour)}</span>
                    <span className="dayband__name">{project.name}</span>
                    <span className="dayband__note">{project.moment.note}</span>
                  </button>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  )
}
