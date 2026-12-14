import { useEffect, useState } from 'react'
import {
  capabilitiesFor,
  readBrowserFacts,
  type BrowserFacts,
  type Capability,
  type CapabilityState,
} from '../lib/capabilities'
import { useT } from '../i18n'

const STATE_KEY: Record<CapabilityState, string> = {
  works: 'device.works',
  limited: 'device.limited',
  no: 'device.no',
}

/**
 * Feature detection, on request and in the page. Everything here reads a fact
 * the browser already exposes; there is no probe, no storage and no request.
 */
export default function DeviceCheck() {
  const t = useT()
  const [installOffered, setInstallOffered] = useState(false)
  const [results, setResults] = useState<Capability[] | null>(null)

  useEffect(() => {
    const onPrompt = () => setInstallOffered(true)
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])

  const check = () => {
    const facts: BrowserFacts = { ...readBrowserFacts(window), installOffered }
    setResults(capabilitiesFor(facts))
  }

  return (
    <div className="device" id="device-check">
      <div className="device__head">
        <div>
          <h3 className="device__title">{t('device.title')}</h3>
          <p className="device__lede">{t('device.lede')}</p>
        </div>
        <button className="btn btn--ghost device__button" type="button" onClick={check}>
          {results ? t('device.again') : t('device.check')}
        </button>
      </div>

      <div className="device__output" aria-live="polite">
        {results ? (
          <ul className="device__list" aria-label={t('device.results')}>
            {results.map((capability) => (
              <li className={`device__item device__item--${capability.state}`} key={capability.id}>
                <span className={`device__state device__state--${capability.state}`}>
                  {t(STATE_KEY[capability.state])}
                </span>
                <span className="device__name">{t(`device.items.${capability.id}`)}</span>
                <span className="device__reason">{t(capability.reasonKey)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="device__idle">{t('device.idle')}</p>
        )}
      </div>
    </div>
  )
}
