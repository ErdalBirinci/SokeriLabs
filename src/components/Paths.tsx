import { paths, stepsOf } from '../data/paths'
import DeviceCheck from './DeviceCheck'

/**
 * The finder answers “which one?”. These four paths answer “in what order?”,
 * for the situations people actually arrive with. Each step links straight to
 * the tool's live site; nothing is copied or hosted here.
 */
export default function Paths() {
  return (
    <section className="section paths" id="paths" data-num="03">
      <div className="shell">
        <div className="paths__head">
          <div>
            <p className="eyebrow reveal">
              <span className="eyebrow__dot" aria-hidden="true" />
              03 — Starting paths
            </p>
            <h2 className="h2 reveal">
              Four ways in.
              <br />
              Three steps <em>each</em>.
            </h2>
          </div>
          <p className="paths__lede reveal">
            Pick the situation, not the feature. Each step opens the real tool, in the order it tends to
            help — and you can leave the path at any point.
          </p>
        </div>

        <div className="paths__grid">
          {paths.map((path, pathIndex) => (
            <article className="path reveal" key={path.id} id={`path-${path.id}`}>
              <header className="path__head">
                <span className="path__index" aria-hidden="true">
                  {String(pathIndex + 1).padStart(2, '0')}
                </span>
                <h3 className="path__label">{path.label}</h3>
              </header>
              <p className="path__intro">{path.intro}</p>
              <ol className="path__steps">
                {stepsOf(path).map((step, stepIndex) => (
                  <li className="path__step" key={`${path.id}-${step.toolId}`}>
                    <span className="path__step-index" aria-hidden="true">
                      {stepIndex + 1}
                    </span>
                    <div className="path__step-body">
                      <a
                        className="path__link"
                        href={step.project.live}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {step.project.name}
                        <span aria-hidden="true"> ↗</span>
                        <span className="sr-only"> — opens in a new tab</span>
                      </a>
                      <p className="path__reason">{step.reason}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>

        <p className="paths__note reveal">
          These are suggestions, not medical advice. Each one is a separate tool, and none of them
          replaces your care team.
        </p>

        <DeviceCheck />
      </div>
    </section>
  )
}
