#!/usr/bin/env node
/**
 * The `.sokeri.json` envelope is the only thing that lets one tool read what
 * another wrote, so its rules are checked rather than described. This validates
 * the example the specification ships with, and proves the checks fail when the
 * rules are broken: a validator that accepts everything is worse than none.
 */
import { readFile } from 'node:fs/promises'

const EXAMPLE = 'docs/format/example.sokeri.json'
const VERSION = /^1\.\d+$/
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})$/
const DAY = /^\d{4}-\d{2}-\d{2}$/

const problems = (document) => {
  const issues = []
  const bad = (path, message) => issues.push(`${path}: ${message}`)

  if (document.format !== 'sokeri') bad('format', 'must be "sokeri"')
  if (typeof document.version !== 'string' || !VERSION.test(document.version)) {
    bad('version', 'must be a 1.x version string')
  }
  if (!document.generator?.tool || !document.generator?.version) {
    bad('generator', 'tool and version are required')
  }
  if (typeof document.exportedAt !== 'string' || !ISO.test(document.exportedAt)) {
    bad('exportedAt', 'must be an ISO 8601 timestamp with an offset')
  }

  const units = document.units ?? {}
  const expected = { glucose: 'mmol/L', insulin: 'U', carbohydrate: 'g', ketones: 'mmol/L' }
  for (const [key, value] of Object.entries(expected)) {
    if (units[key] !== value) bad(`units.${key}`, `must be "${value}"`)
  }

  if (!document.subject?.timeZone) bad('subject.timeZone', 'an IANA zone is required for local times')

  for (const key of ['readings', 'meals', 'doses', 'cycles', 'notes']) {
    if (!Array.isArray(document[key])) bad(key, 'must be an array, even when empty')
  }

  for (const [index, reading] of (document.readings ?? []).entries()) {
    const at = `readings[${index}]`
    if (typeof reading.at !== 'string' || !ISO.test(reading.at)) bad(at, 'at must be an ISO 8601 timestamp')
    if (typeof reading.mmol !== 'number' || !Number.isFinite(reading.mmol)) {
      bad(at, 'mmol must be a finite number')
    } else if (reading.mmol <= 0 || reading.mmol > 60) {
      bad(at, 'mmol is outside any plausible glucose range')
    }
    if (reading.mgdl !== undefined) bad(at, 'mgdl is not part of the envelope; convert to mmol')
  }

  for (const [index, meal] of (document.meals ?? []).entries()) {
    const at = `meals[${index}]`
    if (typeof meal.at !== 'string' || !ISO.test(meal.at)) bad(at, 'at must be an ISO 8601 timestamp')
    if (meal.carbsG !== undefined && (typeof meal.carbsG !== 'number' || meal.carbsG < 0)) {
      bad(at, 'carbsG must be a non-negative number')
    }
    if (meal.bolusU !== undefined && (typeof meal.bolusU !== 'number' || meal.bolusU < 0)) {
      bad(at, 'bolusU must be a non-negative number')
    }
  }

  for (const [index, dose] of (document.doses ?? []).entries()) {
    const at = `doses[${index}]`
    if (typeof dose.at !== 'string' || !ISO.test(dose.at)) bad(at, 'at must be an ISO 8601 timestamp')
    if (typeof dose.units !== 'number' || !Number.isFinite(dose.units) || dose.units <= 0) {
      bad(at, 'units must be positive')
    }
    if (!['basal', 'bolus', 'correction'].includes(dose.kind)) {
      bad(at, 'kind must be basal, bolus or correction')
    }
  }

  for (const [index, cycle] of (document.cycles ?? []).entries()) {
    const at = `cycles[${index}]`
    if (typeof cycle.date !== 'string' || !DAY.test(cycle.date)) bad(at, 'date must be YYYY-MM-DD')
    if (cycle.day !== undefined && (!Number.isInteger(cycle.day) || cycle.day < 1 || cycle.day > 60)) {
      bad(at, 'day must be an integer between 1 and 60')
    }
  }

  return issues
}

const document = JSON.parse(await readFile(EXAMPLE, 'utf8'))
const failures = problems(document)

// A validator that cannot reject is not a validator: break one rule at a time.
const mutations = [
  ['wrong format', (copy) => { copy.format = 'sokeri-labs' }],
  ['missing version', (copy) => { delete copy.version }],
  ['mg/dL left in place', (copy) => { copy.readings[0].mgdl = 115 }],
  ['reading without a timestamp', (copy) => { delete copy.readings[0].at }],
  ['impossible glucose', (copy) => { copy.readings[0].mmol = 600 }],
  ['negative insulin', (copy) => { copy.doses[0].units = -2 }],
  ['unknown dose kind', (copy) => { copy.doses[0].kind = 'guess' }],
  ['missing arrays', (copy) => { delete copy.meals }],
]

for (const [name, mutate] of mutations) {
  const copy = structuredClone(document)
  mutate(copy)
  if (!problems(copy).length) {
    failures.push(`the validator accepted a deliberately broken file (${name})`)
  }
}

if (failures.length) {
  console.error('The .sokeri.json envelope does not hold:')
  for (const failure of failures) console.error(`  - ${failure}`)
  process.exit(1)
}

console.log(`The example envelope is valid and ${mutations.length} deliberate violations were rejected.`)
