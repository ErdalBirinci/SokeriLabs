import records from './categories.json'

/**
 * The problem-first axis of the hub.
 *
 * A tool's discipline ("Drive", "Eat") names the moment it owns; a category
 * names the problem a visitor arrives with. They are deliberately separate:
 * someone looking for help with food should not have to know that SokeriPlate
 * exists, and one tool can honestly answer more than one problem.
 *
 * The ids are the contract with `projects.json` and `build-pages.mjs`; the
 * labels and blurbs live in the JSON so the page builder can read the same
 * words without importing TypeScript.
 */
const CATEGORY_IDS = ['glucose', 'food', 'exercise', 'daily', 'safety', 'learning'] as const

export type CategoryId = (typeof CATEGORY_IDS)[number]

export type Category = { id: CategoryId; label: string; blurb: string }

type CategoryRecord = { id: string; label: string; blurb: string }

const source = records as CategoryRecord[]

// Position is deliberate: the JSON is rendered in this order, and its ids are
// the contract with every record in projects.json. A count, order or id
// mismatch fails at import instead of leaving a filter that renders nothing.
if (source.length !== CATEGORY_IDS.length) {
  throw new Error(
    `categories.json lists ${source.length} categories; the code knows ${CATEGORY_IDS.length}`,
  )
}

export const categories: Category[] = CATEGORY_IDS.map((id, index) => {
  const entry = source[index]
  if (entry.id !== id) {
    throw new Error(
      `categories.json must list "${id}" at position ${index + 1}, not "${entry.id}"`,
    )
  }
  return { id, label: entry.label, blurb: entry.blurb }
})

const byId = new Map(categories.map((category) => [category.id, category]))

export const isCategoryId = (value: string): value is CategoryId => byId.has(value as CategoryId)

export const categoryById = (id: string) => (isCategoryId(id) ? byId.get(id) : undefined)

/** Labels for a tool, in the registry's own order, skipping anything unknown. */
export const categoryLabels = (ids: readonly CategoryId[]) =>
  ids.map((id) => byId.get(id)?.label).filter((label): label is string => Boolean(label))
