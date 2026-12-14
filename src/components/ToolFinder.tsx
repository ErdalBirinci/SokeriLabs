import { useEffect, useMemo, useState } from 'react'
import {
  answerCode,
  emptyAnswers,
  parseAnswerCode,
  rankMatches,
  type Answers,
} from '../data/toolFinder'
import { useI18n, useProjects, useQuestions } from '../i18n'
import { RichText } from '../i18n/Rich'

type Props = { onOpen: (id: string) => void }

/**
 * A shared result is a list of option positions, one per question, '.' for
 * skipped — never the words. The same link therefore opens the same result in
 * either language, which is the point of keeping the positions in the address.
 */
function answersFromUrl(): Answers | null {
  if (typeof window === 'undefined') return null
  const code = new URLSearchParams(window.location.search).get('find')
  return code ? parseAnswerCode(code) : null
}

export default function ToolFinder({ onOpen }: Props) {
  const { t } = useI18n()
  const questions = useQuestions()
  const projects = useProjects()
  const preset = useMemo(answersFromUrl, [])
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Answers>(preset ?? emptyAnswers())
  const [finished, setFinished] = useState(Boolean(preset))
  const [copied, setCopied] = useState(false)

  const ranked = useMemo(() => rankMatches(answers), [answers])
  const project = ranked[0] ? projects.find((entry) => entry.id === ranked[0].id) ?? null : null
  const runnerUp = ranked[1] ? projects.find((entry) => entry.id === ranked[1].id) ?? null : null

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (finished) params.set('find', answerCode(answers))
    else params.delete('find')
    const search = params.toString()
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`,
    )
  }, [finished, answers])

  const choose = (position: number) => {
    const next = [...answers]
    next[step] = position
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
    setAnswers(emptyAnswers())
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
  const chosenLabels = answers
    .map((answer, index) => (answer === null ? null : questions[index]?.options[answer] ?? null))
    .filter((label): label is string => Boolean(label))

  if (!current) return null

  return (
    <section className="section finder" id="finder" data-num="02">
      <div className="shell">
        <div className="finder__head">
          <div>
            <p className="eyebrow reveal">
              <span className="eyebrow__dot" aria-hidden="true" />
              {t('finder.eyebrow')}
            </p>
            <h2 className="h2 reveal">
              {t('finder.title.0')}
              <br />
              <RichText text={t('finder.title.1')} />
            </h2>
          </div>
          <p className="finder__lede reveal">{t('finder.lede')}</p>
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
              {finished ? t('finder.result') : t('finder.step', { step: step + 1, total: questions.length })}
            </span>
          </div>

          <div className="finder__stage" aria-live="polite">
            {!finished ? (
              <div key={current.id} className="finder__step">
                <h3>{current.prompt}</h3>
                <p className="finder__hint">{current.hint}</p>
                <div className="finder__options" role="group" aria-label={current.prompt}>
                  {current.options.map((option, position) => (
                    <button
                      key={option}
                      type="button"
                      className={`finder__option${answers[step] === position ? ' is-chosen' : ''}`}
                      onClick={() => choose(position)}
                    >
                      <span>{option}</span>
                      <span aria-hidden="true">→</span>
                    </button>
                  ))}
                </div>
                <div className="finder__under">
                  {step > 0 ? (
                    <button className="finder__back" type="button" onClick={back}>
                      {t('finder.back')}
                    </button>
                  ) : null}
                  <button className="finder__skip" type="button" onClick={skip}>
                    {t('finder.skip')}
                  </button>
                </div>
              </div>
            ) : project ? (
              <div className="finder__result">
                <span className="finder__result-label">{t('finder.bestFit')}</span>
                <h3 className="finder__result-name" style={{ ['--accent' as string]: project.accent }}>
                  {project.name}
                </h3>
                <p className="finder__result-tagline">{project.tagline}</p>
                <ul className="finder__reasons">
                  {chosenLabels.map((answer) => (
                    <li key={answer}>{answer}</li>
                  ))}
                </ul>
                <div className="finder__actions">
                  <button className="btn btn--primary" type="button" onClick={() => onOpen(project.id)}>
                    {t('finder.preview')} <span aria-hidden="true">↗</span>
                  </button>
                  <a className="btn btn--ghost" href={project.tryLink} target="_blank" rel="noreferrer">
                    {t('finder.tryNow')}
                  </a>
                  <button className="finder__back" type="button" onClick={reset}>
                    {t('finder.startOver')}
                  </button>
                </div>

                <div className="finder__share">
                  <button className="finder__copy" type="button" onClick={copy}>
                    {copied ? t('finder.copied') : t('finder.copy')}
                  </button>
                  <span aria-live="polite" className="finder__copy-note">
                    {copied ? t('finder.copyNote') : ''}
                  </span>
                </div>

                {runnerUp ? (
                  <div className="finder__second">
                    <span className="finder__result-label">{t('finder.alsoConsider')}</span>
                    <p>
                      <strong>{runnerUp.name}</strong> — {runnerUp.tagline}
                    </p>
                    <button type="button" className="finder__second-open" onClick={() => onOpen(runnerUp.id)}>
                      {t('finder.previewName', { name: runnerUp.name })} <span aria-hidden="true">↗</span>
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="finder__result">
                <span className="finder__result-label">{t('finder.noFit')}</span>
                <h3 className="finder__result-name">{t('finder.nothing')}</h3>
                <p className="finder__result-tagline">{t('finder.noFitBody')}</p>
                <div className="finder__actions">
                  <button className="btn btn--primary" type="button" onClick={reset}>
                    {t('finder.startOver')}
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
