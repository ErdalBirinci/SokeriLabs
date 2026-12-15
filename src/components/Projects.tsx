import { useEffect, useMemo, useState } from 'react'
import { isCategoryId, type CategoryId } from '../data/categories'
import type { Group } from '../data/projects'
import { matchesQuery } from '../lib/search'
import type { Versions } from '../lib/versions'
import type { Live } from '../lib/live'
import { useCategoryLabels, useCategories, useI18n, useProjects } from '../i18n'
import { RichLines } from '../i18n/Rich'
import CategoryExplorer from './CategoryExplorer'
import ProjectCard from './ProjectCard'
import MomentMap from './MomentMap'
import Latest from './Latest'

const FILTERS = [
  { id: 'all', key: 'projects.all' },
  { id: 'browser', key: 'projects.browser' },
  { id: 'android', key: 'projects.android' },
  { id: 'installable', key: 'projects.installable' },
  { id: 'offline', key: 'projects.offline' },
  { id: 'local', key: 'projects.local' },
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
  live: Live | null
  onOpen: (id: string) => void
}

export default function Projects({ focusId, versions, live, onOpen }: Props) {
  const { t, list, locale } = useI18n()
  // Every card says the day the weekly live check last reached its site.
  const checkedDate = live?.checked
    ? new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(
        new Date(`${live.checked}T12:00:00Z`),
      )
    : null
  const projects = useProjects()
  const categories = useCategories()
  const categoryLabels = useCategoryLabels()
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

  const needLabel = need === 'all' ? null : categories.find((category) => category.id === need)?.label ?? null

  const shown = useMemo(() => {
    return projects.filter((project) => {
      if (need !== 'all' && !project.categories.includes(need)) return false
      if (filter === 'local' && !project.staysOnDevice) return false
      if (filter !== 'all' && filter !== 'local' && !project.groups.includes(filter as Group)) return false
      if (!query.trim()) return true
      // A visitor searches for the problem as often as for the name, so the
      // category label, the description and the feature bullets are searchable.
      // The matcher tolerates a typo, a Turkish letter and a few synonyms.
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
  }, [projects, query, filter, need, categoryLabels])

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
              {t('projects.eyebrow')}
            </p>
            <h2 className="h2 reveal">
              <RichLines lines={list('projects.title')} />
            </h2>
          </div>
          <div className="projects__intro reveal">
            <p>{t('projects.intro')}</p>
            <span className="projects__count">
              <strong>{String(projects.length).padStart(2, '0')}</strong>{' '}
              {t('projects.countTail', { first: projects[0].discipline.toLowerCase() })}
            </span>
          </div>
        </div>

        <CategoryExplorer value={need} onChange={setNeed} />

        <MomentMap onOpen={onOpen} />

        <div className="projects__controls reveal">
          <div className="filter" role="group" aria-label={t('projects.filterGroup')}>
            {FILTERS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={filter === item.id}
                className={filter === item.id ? 'is-active' : undefined}
                onClick={() => setFilter(item.id)}
              >
                {item.id === 'all' ? t('projects.all', { count: projects.length }) : t(item.key)}
              </button>
            ))}
          </div>

          <div className="search">
            <label className="sr-only" htmlFor="tool-search">
              {t('projects.searchLabel')}
            </label>
            <input
              id="tool-search"
              type="search"
              value={query}
              placeholder={t('projects.searchPlaceholder')}
              autoComplete="off"
              onChange={(event) => setQuery(event.target.value)}
            />
            {query ? (
              <button
                type="button"
                className="search__clear"
                onClick={() => setQuery('')}
                aria-label={t('projects.clearSearch')}
              >
                ✕
              </button>
            ) : null}
          </div>

          <div className="projects__view">
            <span className="projects__found" role="status">
              {t('projects.found', { shown: shown.length, total: projects.length })}
              {needLabel ? ` · ${needLabel}` : ''}
            </span>
            <button
              type="button"
              className="projects__density"
              aria-pressed={compact}
              onClick={() => setCompact((value) => !value)}
            >
              {compact ? t('projects.comfortable') : t('projects.compact')}
            </button>
            <button type="button" className="projects__print" onClick={() => window.print()}>
              {t('projects.print')}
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
                checked={checkedDate}
                onOpen={onOpen}
              />
            ))}
          </div>
        ) : (
          <div className="projects__empty">
            <p>
              {t('projects.emptyPrefix')}{' '}
              {query ? <strong>“{query}”</strong> : <strong>{t('projects.emptyThisFilter')}</strong>}
              {filter !== 'all' ? t('projects.emptyInGroup') : ''}.
            </p>
            <button type="button" className="btn btn--ghost" onClick={reset}>
              {t('projects.showAll', { count: projects.length })}
            </button>
          </div>
        )}

        <Latest versions={versions} />
      </div>
    </section>
  )
}
