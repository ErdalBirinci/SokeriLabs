import { useCallback, useEffect, useRef, useState } from 'react'
import Nav from './components/Nav'
import Hero from './components/Hero'
import Mission from './components/Mission'
import ToolFinder from './components/ToolFinder'
import Projects from './components/Projects'
import System from './components/System'
import Approach from './components/Approach'
import Closing from './components/Closing'
import Footer from './components/Footer'
import ProjectModal from './components/ProjectModal'
import { projectById, projects } from './data/projects'
import { useVersions } from './lib/versions'

export default function App() {
  const [focusId, setFocusId] = useState<string | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const highlightTimer = useRef<number | undefined>(undefined)
  const versions = useVersions()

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
        Skip to content
      </a>
      <div className="grain" aria-hidden="true" />
      <Nav />
      <main id="main">
        <Hero onSelect={select} />
        <Mission />
        <ToolFinder onOpen={setActiveId} />
        <Projects focusId={focusId} versions={versions} onOpen={setActiveId} />
        <System />
        <Approach />
        <Closing />
      </main>
      <Footer />
      <ProjectModal project={projectById(activeId) ?? null} onClose={() => setActiveId(null)} />
    </div>
  )
}
