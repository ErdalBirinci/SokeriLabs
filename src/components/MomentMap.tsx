import { useI18n, useProjects } from '../i18n'

const BAND_HOURS = 4

const bandStarts = [0, 4, 8, 12, 16, 20]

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
  const { t, list } = useI18n()
  const projects = useProjects()
  const labels = list('days.bands')

  const day = bandStarts.map((start, index) => ({
    start,
    label: labels[index] ?? '',
    end: start + BAND_HOURS,
    tools: projects
      .filter((project) => project.moment.hour >= start && project.moment.hour < start + BAND_HOURS)
      .sort((a, b) => a.moment.hour - b.moment.hour),
  }))

  return (
    <div className="days reveal" aria-labelledby="days-title">
      <div className="days__head">
        <h3 id="days-title">{t('days.title')}</h3>
        <p>{t('days.lede')}</p>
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
