import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, TouchEvent } from 'react'
import type { Project } from '../data/projects'
import { toolPage } from '../data/projects'
import { useCategoryLabels, useI18n } from '../i18n'
import { useVersions } from '../lib/versions'
import { useLive } from '../lib/live'
import { healthLine } from '../lib/health'

type Props = {
  project: Project | null
  onClose: () => void
}

export default function ProjectModal({ project, onClose }: Props) {
  const { t, locale } = useI18n()
  const categoryLabels = useCategoryLabels()
  const dialog = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const touchX = useRef<number | null>(null)
  const [imageIndex, setImageIndex] = useState(0)
  const [shape, setShape] = useState<'wide' | 'phone'>('wide')
  const [zoomed, setZoomed] = useState(false)
  const versions = useVersions()
  const live = useLive()

  useEffect(() => {
    const node = dialog.current
    if (!node) return
    if (project) {
      if (!node.open) {
        opener.current = document.activeElement as HTMLElement | null
        node.showModal()
      }
      setImageIndex(0)
      setZoomed(false)
      document.body.classList.add('is-locked')
    } else {
      if (node.open) node.close()
      document.body.classList.remove('is-locked')
      // The card that opened the dialog is still where the visitor left it.
      opener.current?.focus?.()
      opener.current = null
    }
    return () => {
      document.body.classList.remove('is-locked')
    }
  }, [project])

  const shots = project?.preview ?? []
  const current = shots[imageIndex]

  // The next screenshot is decoded while the current one is being read.
  useEffect(() => {
    if (!project || shots.length < 2) return
    ;[shots[(imageIndex + 1) % shots.length], shots[(imageIndex - 1 + shots.length) % shots.length]].forEach(
      (shot) => {
        if (shot) new Image().src = shot.src
      },
    )
  }, [project, imageIndex, shots])

  const step = (direction: number) => {
    if (!shots.length) return
    setZoomed(false)
    setImageIndex((index) => (index + direction + shots.length) % shots.length)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === 'Escape' && zoomed) {
      event.preventDefault()
      setZoomed(false)
      return
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      step(1)
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      step(-1)
    }
  }

  const onTouchStart = (event: TouchEvent<HTMLElement>) => {
    if (zoomed) return
    touchX.current = event.touches[0]?.clientX ?? null
  }

  const onTouchEnd = (event: TouchEvent<HTMLElement>) => {
    if (zoomed || touchX.current === null) return
    const delta = (event.changedTouches[0]?.clientX ?? touchX.current) - touchX.current
    touchX.current = null
    if (Math.abs(delta) > 44) step(delta < 0 ? 1 : -1)
  }

  return (
    <dialog
      ref={dialog}
      className="modal"
      onClose={onClose}
      onKeyDown={onKeyDown}
      onCancel={(event) => {
        if (zoomed) {
          event.preventDefault()
          setZoomed(false)
        }
      }}
      onClick={(event) => {
        if (event.target === dialog.current) onClose()
      }}
      aria-labelledby={project ? `modal-title-${project.id}` : undefined}
    >
      {project ? (
        <div className="modal__panel" style={{ ['--accent' as string]: project.accent }}>
          <header className="modal__head">
            <span className="modal__index">{project.index}</span>
            <span className="modal__discipline">
              {project.discipline}
              <span className="modal__moment">{project.moment.note}</span>
            </span>
            <button className="modal__close" type="button" onClick={onClose} aria-label={t('modal.close')}>
              ✕
            </button>
          </header>

          <div className="modal__grid">
            <figure
              className={`modal__media${zoomed ? ' is-zoomed' : ''}`}
              onTouchStart={onTouchStart}
              onTouchEnd={onTouchEnd}
            >
              {current ? (
                <div className={`shot shot--${shape}`}>
                  {shape === 'wide' ? (
                    <span className="shot__chrome" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                      <em>{project.name.toLowerCase()}</em>
                    </span>
                  ) : null}
                  <button
                    type="button"
                    className="shot__zoom"
                    onClick={() => setZoomed((value) => !value)}
                    aria-label={zoomed ? t('modal.zoomOut') : t('modal.zoomIn')}
                  >
                    <img
                      src={current.src}
                      alt={`${project.name}: ${current.caption}`}
                      onLoad={(event) =>
                        setShape(
                          event.currentTarget.naturalWidth >= event.currentTarget.naturalHeight
                            ? 'wide'
                            : 'phone',
                        )
                      }
                    />
                  </button>
                  {zoomed ? (
                    <button
                      type="button"
                      className="shot__exit"
                      onClick={() => setZoomed(false)}
                      aria-label={t('modal.zoomOut')}
                    >
                      ✕
                    </button>
                  ) : null}
                </div>
              ) : (
                <div className="modal__media-empty">{t('modal.noShots')}</div>
              )}

              {shots.length > 1 ? (
                <>
                  <button
                    className="modal__nav modal__nav--prev"
                    type="button"
                    onClick={() => step(-1)}
                    aria-label={t('modal.previous')}
                  >
                    ←
                  </button>
                  <button
                    className="modal__nav modal__nav--next"
                    type="button"
                    onClick={() => step(1)}
                    aria-label={t('modal.next')}
                  >
                    →
                  </button>
                  <div className="modal__dots" role="group" aria-label={t('modal.screenshots')}>
                    {shots.map((shot, index) => (
                      <button
                        key={shot.src}
                        type="button"
                        className={index === imageIndex ? 'is-current' : undefined}
                        aria-label={t('modal.shotLabel', { index: index + 1, caption: shot.caption })}
                        aria-current={index === imageIndex ? 'true' : undefined}
                        onClick={() => {
                          setZoomed(false)
                          setImageIndex(index)
                        }}
                      />
                    ))}
                  </div>
                </>
              ) : null}

              <figcaption>
                <span>{current?.caption}</span>
                <span className="modal__counter">
                  {shots.length > 1
                    ? t('modal.counter', { index: imageIndex + 1, total: shots.length })
                    : t('modal.oneScreen')}
                </span>
              </figcaption>
              {shots.length > 1 ? (
                <p className="modal__hint" aria-hidden="true">
                  {t('modal.hint')}
                </p>
              ) : null}
            </figure>

            <div className="modal__body">
              <h3 className="modal__title" id={`modal-title-${project.id}`}>
                {project.name}
              </h3>
              <p className="modal__tagline">{project.tagline}</p>
              <p className="modal__platform">{project.platform}</p>
              <p className="modal__health">{healthLine(project.id, versions, live, locale, t)}</p>
              <p className="modal__needs">
                {t('modal.helpWith')}
                {categoryLabels(project.categories).join(' · ')}
              </p>
              <p className="modal__desc">{project.description}</p>

              <ul className="modal__features">
                {project.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>

              <p className="modal__note">
                {t('modal.data', { storage: project.storage, leaves: project.leavesDevice })}
              </p>

              <p className="modal__note modal__note--limits">
                <strong>{t('modal.limits')}</strong> {project.safety}
              </p>

              <div className="modal__links">
                <a className="btn btn--primary" href={project.tryLink} target="_blank" rel="noreferrer">
                  {t('card.tryIt')} <span aria-hidden="true">↗</span>
                </a>
                <a className="btn btn--ghost" href={project.docsLink} target="_blank" rel="noreferrer">
                  {t('modal.howItWorks')}
                </a>
                <a className="modal__textlink" href={project.repo} target="_blank" rel="noreferrer">
                  GitHub ↗
                </a>
                <a className="modal__textlink" href={toolPage(project.id, locale)}>
                  {t('modal.fullPage')}
                </a>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </dialog>
  )
}
