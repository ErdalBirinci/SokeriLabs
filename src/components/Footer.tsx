import { projects } from '../data/projects'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="shell footer__grid">
        <div className="footer__brand">
          <a className="brand" href="#top">
            <span className="brand__mark" aria-hidden="true">
              <svg viewBox="0 0 64 64" width="26" height="26">
                <path className="brand__ring" d="M32 8 L52.78 20 L52.78 44 L32 56 L11.22 44 L11.22 20 Z" />
                <circle className="brand__dot" cx="32" cy="32" r="6.5" />
              </svg>
            </span>
            <span className="brand__word">Sokeri</span>
            <span className="brand__badge">Labs</span>
          </a>
          <p>Small tools for type 1 diabetes, built to keep your data where it belongs.</p>
        </div>

        <div className="footer__projects">
          <span className="footer__col-title">The tools</span>
          <ul>
            {projects.map((project) => (
              <li key={project.id}>
                <a href={project.live} target="_blank" rel="noreferrer">
                  {project.name}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="footer__meta">
          <span>© {new Date().getFullYear()} Sokeri Labs</span>
          <span>Built in Espoo, Finland</span>
          <a href="https://github.com/ErdalBirinci/SokeriLabs/blob/main/LICENSE" target="_blank" rel="noreferrer">
            MIT-licensed
          </a>
          <a href="./disclaimer.html">Disclaimer</a>
          <a href="./privacy.html">Privacy</a>
          <a href="./accessibility.html">Accessibility</a>
          <a href="./limits.html">What these tools cannot do</a>
          <a href={`${import.meta.env.BASE_URL}tools/`}>All tools</a>
          <a href={`${import.meta.env.BASE_URL}changelog/`}>Changelog</a>
        </div>
      </div>

      <div className="shell footer__legal">
        <p>
          The projects are personal, independent and educational. None of them is a certified medical
          device: no CE mark under Regulation (EU) 2017/745, no UKCA mark, no FDA clearance. Four of them
          return dosing-related estimates, which are educational and must be checked with your diabetes team;
          nothing on this site is medical advice. This site sets no cookies and counts visits without
          identifiers, through a cookieless counter; the privacy notice explains what that counter records,
          what the hosting provider logs, your rights under the GDPR, and how to reach the publisher.
        </p>
      </div>
    </footer>
  )
}
