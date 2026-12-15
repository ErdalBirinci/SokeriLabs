import { useCallback, useEffect, useRef, useState } from 'react'
import Nav from './components/Nav'
import Hero from './components/Hero'
import Mission from './components/Mission'
import ToolFinder from './components/ToolFinder'
import Paths from './components/Paths'
import Projects from './components/Projects'
import System from './components/System'
import Approach from './components/Approach'
import Closing from './components/Closing'
import Footer from './components/Footer'
import ProjectModal from './components/ProjectModal'
import OfflineNotice from './components/OfflineNotice'
import BackToTop from './components/BackToTop'
import Thanks from './components/Thanks'
import { useI18n, useProject, useProjects } from './i18n'
import { useVersions } from './lib/versions'
import { useLive } from './lib/live'

/** ?tool=<id> opens a preview, so one tool can be linked from a chat. */
function syncToolParam(id: string | null) {
  const url = new URL(window.location.href)
  if (id) url.searchParams.set('tool', id)
  else url.searchParams.delete('tool')
  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
}

export default function App() {
  const projects = useProjects()
  const { t } = useI18n()
  const [focusId, setFocusId] = useState<string | null>(null)
  const [activeId, setActiveId] = useState<string | null>(() => {
    const id = new URLSearchParams(window.location.search).get('tool')
    return id && projects.some((project) => project.id === id) ? id : null
  })
  const activeProject = useProject(activeId)
  const highlightTimer = useRef<number | undefined>(undefined)
  const versions = useVersions()
  const live = useLive()

  const select = useCallback((id: string) => {
    const element = document.getElementById(id)
    if (!element) return
    setFocusId(id)
    window.history.replaceState(null, '', `#${id}`)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    element.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' })
    window.clearTimeout(highlightTimer.current)
    highlightTimer.current = window.setTimeout(() => setFocusId(null), 2800)
  }, [])

  const openTool = useCallback((id: string) => {
    setActiveId(id)
    syncToolParam(id)
  }, [])

  const closeTool = useCallback(() => {
    setActiveId(null)
    syncToolParam(null)
  }, [])

  useEffect(() => {
    const applyHash = () => {
      const id = decodeURIComponent(window.location.hash.replace('#', ''))
      if (projects.some((project) => project.id === id)) {
        window.setTimeout(() => select(id), 260)
      }
    }
    if (window.location.hash) applyHash()
    window.addEventListener('hashchange', applyHash)
    return () => window.removeEventListener('hashchange', applyHash)
  }, [select])

  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>('.reveal'))

    if (!('IntersectionObserver' in window)) {
      elements.forEach((element) => element.classList.add('is-in'))
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    )

    elements.forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [])

  return (
    <div className="site">
      <a className="skip-link" href="#main">
        {t('notice.skip')}
      </a>
      <div className="grain" aria-hidden="true" />
      <Nav />
      <OfflineNotice />
      <Thanks />
      <main id="main">
        <Hero onSelect={select} onOpen={openTool} />
        <Mission />
        <ToolFinder onOpen={openTool} />
        <Paths />
        <Projects focusId={focusId} versions={versions} live={live} onOpen={openTool} />
        <System />
        <Approach />
        <Closing />
      </main>
      <Footer />
      <BackToTop />
      <ProjectModal project={activeProject} onClose={closeTool} />
    </div>
  )
}
