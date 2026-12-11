import { useEffect, useMemo, useState } from 'react'
import { categoryById, categoryLabels, isCategoryId, type CategoryId } from '../data/categories'
import { projects, type Group } from '../data/projects'
import { matchesQuery } from '../lib/search'
import type { Versions } from '../lib/versions'
import CategoryExplorer from './CategoryExplorer'
import ProjectCard from './ProjectCard'
import MomentMap from './MomentMap'
import Latest from './Latest'

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'browser', label: 'In a browser' },
  { id: 'android', label: 'On Android' },
  { id: 'installable', label: 'Installable' },
  { id: 'offline', label: 'Works offline' },
  { id: 'local', label: 'Never leaves the device' },
] as const

type FilterId = (typeof FILTERS)[number]['id']
type Need = CategoryId | 'all'

const isFilter = (value: string | null): value is FilterId =>
  FILTERS.some((filter) => filter.id === value)

/** The need filter is validated against the same registry the buttons render from. */
function initialNeed(): Need {
  if (typeof window === 'undefined') return 'all'
  const value = new URLSearchParams(window.location.search).get('need')
  return value && isCategoryId(value) ? value : 'all'
}

/** The filters and the query live in the URL, so a filtered view can be shared. */
function initialFilter(): FilterId {
  if (typeof window === 'undefined') return 'all'
  const value = new URLSearchParams(window.location.search).get('filter')
  return isFilter(value) ? value : 'all'
}

function initialQuery() {
  if (typeof window === 'undefined') return ''
  return new URLSearchParams(window.location.search).get('q') ?? ''
}

function initialDensity() {
  if (typeof window === 'undefined') return false
  return window.localStorage.getItem('sokeri-density') === 'compact'
}

type Props = {
  focusId: string | null
  versions: Versions
  onOpen: (id: string) => void
}

export default function Projects({ focusId, versions, onOpen }: Props) {
  const [query, setQuery] = useState(initialQuery)
  const [filter, setFilter] = useState<FilterId>(initialFilter)
  const [need, setNeed] = useState<Need>(initialNeed)
  const [compact, setCompact] = useState(initialDensity)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (query) params.set('q', query)
    else params.delete('q')
    if (filter !== 'all') params.set('filter', filter)
    else params.delete('filter')
    if (need !== 'all') params.set('need', need)
    else params.delete('need')
    const search = params.toString()
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`,
    )
  }, [query, filter, need])

  useEffect(() => {
    window.localStorage.setItem('sokeri-density', compact ? 'compact' : 'comfortable')
  }, [compact])

  const needLabel = need === 'all' ? null : categoryById(need)?.label ?? null

  const shown = useMemo(() => {
    return projects.filter((project) => {
      if (need !== 'all' && !project.categories.includes(need)) return false
      if (filter === 'local' && project.leavesDevice !== 'No') return false
      if (filter !== 'all' && filter !== 'local' && !project.groups.includes(filter as Group)) return false
      if (!query.trim()) return true
      // A visitor searches for the problem as often as for the name, so the
      // category label, the description and the feature bullets are searchable.
      // The matcher tolerates a typo and a few everyday synonyms.
      const haystack = [
        project.name,
        project.discipline,
        project.tagline,
        project.description,
        project.platform,
        project.moment.note,
        categoryLabels(project.categories).join(' '),
        ...project.features,
        ...project.tags,
      ].join(' ')
      return matchesQuery(haystack, query)
    })
  }, [query, filter, need])

  const reset = () => {
    setQuery('')
    setFilter('all')
    setNeed('all')
  }

  return (
    <section className="section projects" id="projects" data-num="04">
      <div className="shell">
        <div className="projects__head">
          <div>
            <p className="eyebrow reveal">
              <span className="eyebrow__dot" aria-hidden="true" />
              03 — The tools
            </p>
            <h2 className="h2 reveal">
              {projects.length} small tools, each owning
              <br />
              <em>one</em> moment.
            </h2>
          </div>
          <div className="projects__intro reveal">
            <p>
              Independently useful, deliberately small — from a cockpit and a toolbar to a time-zone
              ladder, a sick-day check, a cycle map and a lock screen that speaks for you. Open any card
              to look inside.
            </p>
            <span className="projects__count">
              <strong>{String(projects.length).padStart(2, '0')}</strong> tools · from{' '}
              {projects[0].discipline.toLowerCase()} to rescue
            </span>
          </div>
        </div>

        <CategoryExplorer value={need} onChange={setNeed} />

        <MomentMap onOpen={onOpen} />

        <div className="projects__controls reveal">
          <div className="filter" role="group" aria-label="Filter the tools">
            {FILTERS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={filter === item.id}
                className={filter === item.id ? 'is-active' : undefined}
                onClick={() => setFilter(item.id)}
              >
                {item.id === 'all' ? `All ${projects.length}` : item.label}
              </button>
            ))}
          </div>

          <div className="search">
            <label className="sr-only" htmlFor="tool-search">
              Search the tools
            </label>
            <input
              id="tool-search"
              type="search"
              value={query}
              placeholder="Search a tool, a problem, a tag"
              autoComplete="off"
              onChange={(event) => setQuery(event.target.value)}
            />
            {query ? (
              <button
                type="button"
                className="search__clear"
                onClick={() => setQuery('')}
                aria-label="Clear the search"
              >
                ✕
              </button>
            ) : null}
          </div>

          <div className="projects__view">
            <span className="projects__found" role="status">
              {shown.length} of {projects.length}
              {needLabel ? ` · ${needLabel}` : ''}
            </span>
            <button
              type="button"
              className="projects__density"
              aria-pressed={compact}
              onClick={() => setCompact((value) => !value)}
            >
              {compact ? 'Comfortable' : 'Compact'}
            </button>
            <button type="button" className="projects__print" onClick={() => window.print()}>
              Print index
            </button>
          </div>
        </div>

        {shown.length ? (
          <div className={`projects__grid${compact ? ' is-compact' : ''}`}>
            {shown.map((project) => (
              <ProjectCard
                project={project}
                key={project.id}
                focused={focusId === project.id}
                version={versions[project.id]?.version ?? null}
                onOpen={onOpen}
              />
            ))}
          </div>
        ) : (
          <div className="projects__empty">
            <p>
              No tool matches{' '}
              {query ? <strong>“{query}”</strong> : <strong>this filter</strong>}
              {filter !== 'all' ? ' in this group' : ''}.
            </p>
            <button type="button" className="btn btn--ghost" onClick={reset}>
              Show all {projects.length}
            </button>
          </div>
        )}

        <Latest versions={versions} />
      </div>
    </section>
  )
}
