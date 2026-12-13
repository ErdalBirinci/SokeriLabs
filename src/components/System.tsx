import { projects } from '../data/projects'
import TIRChart from './TIRChart'
import DataMatrix from './DataMatrix'

const points = [
  {
    title: 'No accounts, anywhere',
    body: 'Not one of them asks for an email, a password or a profile. Your readings live in localStorage, IndexedDB, an encrypted vault, your own Nightscout server, or a file you keep.',
  },
  {
    title: 'No servers of mine',
    body: 'No ads and no backend of mine to breach. The hub counts page views without cookies or identifiers; the tools talk to nothing. When a tool reaches the network it is to your sensor provider, your own Nightscout — or, in SokeriPeer, the other browser you paired with.',
  },
  {
    title: 'It says what it is not',
    body: 'Every project names its limits: no CE mark, no UKCA mark, no FDA clearance — and the four that return dosing-related output label it as an educational estimate. SokeriQuest publishes the equations its model simplifies; SokeriShield says its rules are not clinically reviewed yet.',
  },
]

export default function System() {
  return (
    <section className="section system" id="system" data-num="05">
      <div className="shell">
        <div className="system__head">
          <div>
            <p className="eyebrow reveal">
              <span className="eyebrow__dot" aria-hidden="true" />
              05 — The shared spine
            </p>
            <h2 className="h2 reveal">
              {projects.length} tools.
              <br />
              One <em>stubborn</em> rule.
            </h2>
          </div>
          <p className="system__lede reveal">
            Nothing is shared between the projects except the philosophy — each one can be installed,
            used and deleted without leaving anything of yours behind.
          </p>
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
          Every limit is written down. <a href="./limits.html">What these tools cannot do, tool by tool →</a>
        </p>

        <div className="demo reveal">
          <div className="demo__head">
            <p className="eyebrow">
              <span className="eyebrow__dot" aria-hidden="true" />
              Try the maths
            </p>
            <h3 className="demo__title">Move the band. Watch time in range change.</h3>
            <p className="demo__lede">
              The same rule sits underneath SokeriReport and SokeriExtension: a target band, and a
              percentage that only means something once you know where the band is.
            </p>
          </div>
          <TIRChart />
        </div>
      </div>
    </section>
  )
}
