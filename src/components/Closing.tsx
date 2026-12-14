import { projects } from '../data/projects'
import { contact } from '../data/contact'
import Donate from './Donate'

export default function Closing() {
  const mit = projects.filter((project) => project.licence === 'MIT').length

  return (
    <section className="closing" id="contact" data-num="07">
      <div className="shell">
        <div className="closing__panel reveal">
          <div className="closing__glow" aria-hidden="true" />
          <p className="eyebrow eyebrow--light">
            <span className="eyebrow__dot" aria-hidden="true" />
            07 — Contact
          </p>

          <h2 className="closing__title">
            Everything is free.
            <br />
            Everything is <em>open</em>.
          </h2>

          <p className="closing__lede">
            {projects.length} small tools built in Espoo, Finland, for people who live with type 1
            diabetes and the people who look after them. If something here is useful, or you would like
            to translate one of them, get in touch.
          </p>

          <div className="closing__actions">
            <Donate variant="closing" />
            {contact.email ? (
              <a className="btn btn--light" href={`mailto:${contact.email}`}>
                Email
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

          <div className="closing__notes">
            <div>
              <span className="closing__note-label">Built for</span>
              <p>People with type 1 diabetes, their families, and the clinicians who see them for fifteen minutes.</p>
            </div>
            <div>
              <span className="closing__note-label">Licence</span>
              <p>
                {mit} of the {projects.length} repositories are MIT-licensed; each tool page names its own.
                Free to use, and translation is welcome.
              </p>
            </div>
            <div>
              <span className="closing__note-label">Not</span>
              <p>A certified medical device, a prescription, or a replacement for your care team.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
