import type { CategoryId } from '../data/categories'
import { useCategories, useI18n, useProjects } from '../i18n'

type Props = {
  value: CategoryId | 'all'
  onChange: (value: CategoryId | 'all') => void
}

/**
 * The problem-first way into the shelf.
 *
 * The counts are derived from the registry, not written by hand, so a new tool
 * appears under its categories the moment it is added. Selecting a category does
 * not hide the other tools' names from a screen reader: it narrows the grid
 * below, states the filter in the URL, and can be undone in one press.
 */
export default function CategoryExplorer({ value, onChange }: Props) {
  const { t } = useI18n()
  const categories = useCategories()
  const projects = useProjects()

  const count = (id: CategoryId) =>
    projects.filter((project) => project.categories.includes(id)).length

  return (
    <div className="needs reveal">
      <div className="needs__head">
        <h3 className="needs__title" id="needs-title">
          {t('needs.title')}
        </h3>
        <p className="needs__lede">{t('needs.lede', { count: projects.length })}</p>
      </div>

      <div className="needs__grid" role="group" aria-labelledby="needs-title">
        {categories.map((category) => {
          const total = count(category.id)
          const active = value === category.id
          return (
            <button
              key={category.id}
              type="button"
              className={`need${active ? ' is-active' : ''}`}
              aria-pressed={active}
              onClick={() => onChange(active ? 'all' : category.id)}
            >
              {active ? (
                <span className="need__tick" aria-hidden="true">
                  ✓
                </span>
              ) : null}
              <span className="need__label">{category.label}</span>
              <span className="need__blurb">{category.blurb}</span>
              <span className="need__count">
                {total === 1 ? t('needs.tool', { count: total }) : t('needs.tools', { count: total })}
              </span>
            </button>
          )
        })}
      </div>

      <div className="needs__foot">
        <span className="needs__note">{t('needs.note')}</span>
        {value !== 'all' ? (
          <button className="needs__clear" type="button" onClick={() => onChange('all')}>
            {t('needs.clear')} <span aria-hidden="true">→</span>
          </button>
        ) : null}
      </div>
    </div>
  )
}
