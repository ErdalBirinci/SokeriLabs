import { useEffect, useMemo, useState } from 'react'
import { questions, rankMatches } from '../data/toolFinder'
import { projectById } from '../data/projects'

type Props = { onOpen: (id: string) => void }

const empty: Array<string | null> = questions.map(() => null)

/** A shared result is a list of option indexes, one per question, '.' for skipped. */
function answersFromUrl(): Array<string | null> | null {
  if (typeof window === 'undefined') return null
  const code = new URLSearchParams(window.location.search).get('find')
  if (!code) return null
  const parts = code.split('.')
  if (parts.length !== questions.length) return null
  const parsed = parts.map((part, index) => {
    if (part === '') return null
    const option = questions[index]?.options[Number(part)]
    return option ? option.label : null
  })
  return parsed.some(Boolean) ? parsed : null
}

export default function ToolFinder({ onOpen }: Props) {
  const preset = useMemo(answersFromUrl, [])
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Array<string | null>>(preset ?? empty)
  const [finished, setFinished] = useState(Boolean(preset))
  const [copied, setCopied] = useState(false)

  const ranked = useMemo(() => rankMatches(answers), [answers])
  const project = ranked[0] ? projectById(ranked[0].id) : null
  const runnerUp = ranked[1] ? projectById(ranked[1].id) : null

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (finished) {
      const code = answers
        .map((answer, index) =>
          answer ? String(questions[index].options.findIndex((option) => option.label === answer)) : '',
        )
        .join('.')
      params.set('find', code)
    } else {
      params.delete('find')
    }
    const search = params.toString()
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`,
    )
  }, [finished, answers])

  const choose = (label: string) => {
    const next = [...answers]
    next[step] = label
    setAnswers(next)
    if (step < questions.length - 1) setStep(step + 1)
    else setFinished(true)
  }

  const skip = () => {
    const next = [...answers]
    next[step] = null
    setAnswers(next)
    if (step < questions.length - 1) setStep(step + 1)
    else setFinished(true)
  }

  const back = () => {
    if (finished) {
      setFinished(false)
      setStep(questions.length - 1)
      return
    }
    if (step > 0) setStep(step - 1)
  }

  const reset = () => {
    setAnswers(empty)
    setStep(0)
    setFinished(false)
    setCopied(false)
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2400)
    } catch {
      setCopied(false)
    }
  }

  const current = questions[step]

  return (
    <section className="section finder" id="finder" data-num="02">
      <div className="shell">
        <div className="finder__head">
          <div>
            <p className="eyebrow reveal">
              <span className="eyebrow__dot" aria-hidden="true" />
              02 — Find your tool
            </p>
            <h2 className="h2 reveal">
              Three questions.
              <br />
              One <em>tool</em> to start with.
            </h2>
          </div>
          <p className="finder__lede reveal">
            None of these replace a care team. But one of them probably fits your day better than the rest
            — answer three questions and see which.
          </p>
        </div>

        <div className="finder__panel reveal">
          <div className="finder__progress" aria-hidden="true">
            {questions.map((question, index) => (
              <span
                key={question.id}
                className={`finder__dot${finished || index < step ? ' is-done' : ''}${
                  index === step && !finished ? ' is-current' : ''
                }`}
              />
            ))}
            <span className="finder__step-label">
              {finished ? 'Result' : `Step ${step + 1} of ${questions.length}`}
            </span>
          </div>

          <div className="finder__stage" aria-live="polite">
            {!finished ? (
              <div key={current.id} className="finder__step">
                <h3>{current.prompt}</h3>
                <p className="finder__hint">{current.hint}</p>
                <div className="finder__options" role="group" aria-label={current.prompt}>
                  {current.options.map((option) => (
                    <button
                      key={option.label}
                      type="button"
                      className={`finder__option${answers[step] === option.label ? ' is-chosen' : ''}`}
                      onClick={() => choose(option.label)}
                    >
                      <span>{option.label}</span>
                      <span aria-hidden="true">→</span>
                    </button>
                  ))}
                </div>
                <div className="finder__under">
                  {step > 0 ? (
                    <button className="finder__back" type="button" onClick={back}>
                      ← Back
                    </button>
                  ) : null}
                  <button className="finder__skip" type="button" onClick={skip}>
                    Not sure — skip this one
                  </button>
                </div>
              </div>
            ) : project ? (
              <div className="finder__result">
                <span className="finder__result-label">Best fit</span>
                <h3 className="finder__result-name" style={{ ['--accent' as string]: project.accent }}>
                  {project.name}
                </h3>
                <p className="finder__result-tagline">{project.tagline}</p>
                <ul className="finder__reasons">
                  {answers.filter(Boolean).map((answer) => (
                    <li key={answer as string}>{answer}</li>
                  ))}
                </ul>
                <div className="finder__actions">
                  <button className="btn btn--primary" type="button" onClick={() => onOpen(project.id)}>
                    Preview it <span aria-hidden="true">↗</span>
                  </button>
                  <a className="btn btn--ghost" href={project.tryLink} target="_blank" rel="noreferrer">
                    Try it now
                  </a>
                  <button className="finder__back" type="button" onClick={reset}>
                    Start over
                  </button>
                </div>

                <div className="finder__share">
                  <button className="finder__copy" type="button" onClick={copy}>
                    {copied ? 'Link copied' : 'Copy this result'}
                  </button>
                  <span aria-live="polite" className="finder__copy-note">
                    {copied ? 'The three answers travel in the link.' : ''}
                  </span>
                </div>

                {runnerUp ? (
                  <div className="finder__second">
                    <span className="finder__result-label">Also consider</span>
                    <p>
                      <strong>{runnerUp.name}</strong> — {runnerUp.tagline}
                    </p>
                    <button type="button" className="finder__second-open" onClick={() => onOpen(runnerUp.id)}>
                      Preview {runnerUp.name} <span aria-hidden="true">↗</span>
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="finder__result">
                <span className="finder__result-label">No clear fit</span>
                <h3 className="finder__result-name">Nothing stood out.</h3>
                <p className="finder__result-tagline">
                  That usually means the answers pulled in different directions — try again and pick the
                  moment, not the feature.
                </p>
                <div className="finder__actions">
                  <button className="btn btn--primary" type="button" onClick={reset}>
                    Start over
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
