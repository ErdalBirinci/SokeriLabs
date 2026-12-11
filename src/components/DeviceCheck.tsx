import { useEffect, useState } from 'react'
import {
  capabilitiesFor,
  readBrowserFacts,
  type BrowserFacts,
  type Capability,
  type CapabilityState,
} from '../lib/capabilities'

const STATE_LABEL: Record<CapabilityState, string> = {
  works: 'Works here',
  limited: 'Limited',
  no: 'Not in this browser',
}

/**
 * Feature detection, on request and in the page. Everything here reads a fact
 * the browser already exposes; there is no probe, no storage and no request.
 */
export default function DeviceCheck() {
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
          <h3 className="device__title">What will run on this device?</h3>
          <p className="device__lede">
            Some tools need one browser feature. This check runs here, stores nothing and sends
            nothing; it only reads what your browser already reports.
          </p>
        </div>
        <button className="btn btn--ghost device__button" type="button" onClick={check}>
          {results ? 'Check again' : 'Check this device'}
        </button>
      </div>

      <div className="device__output" aria-live="polite">
        {results ? (
          <ul className="device__list" aria-label="Device check results">
            {results.map((capability) => (
              <li className={`device__item device__item--${capability.state}`} key={capability.id}>
                <span className={`device__state device__state--${capability.state}`}>
                  {STATE_LABEL[capability.state]}
                </span>
                <span className="device__name">{capability.label}</span>
                <span className="device__reason">{capability.reason}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="device__idle">
            Six checks: calculations, Bluetooth, NFC, install, Android Auto and the browser
            extension.
          </p>
        )}
      </div>
    </div>
  )
}
