import { categories, type CategoryId } from '../data/categories'
import { projects } from '../data/projects'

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
  const count = (id: CategoryId) =>
    projects.filter((project) => project.categories.includes(id)).length

  return (
    <div className="needs reveal">
      <div className="needs__head">
        <h3 className="needs__title" id="needs-title">
          What do you need help with today?
        </h3>
        <p className="needs__lede">
          Six problems, {projects.length} tools. Most of them answer more than one, and none asks for an
          account before it helps.
        </p>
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
                {total} {total === 1 ? 'tool' : 'tools'}
              </span>
            </button>
          )
        })}
      </div>

      <div className="needs__foot">
        <span className="needs__note">Filter by problem, not by product name.</span>
        {value !== 'all' ? (
          <button className="needs__clear" type="button" onClick={() => onChange('all')}>
            Show every need <span aria-hidden="true">→</span>
          </button>
        ) : null}
      </div>
    </div>
  )
}
