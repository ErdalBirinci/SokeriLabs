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
const SITE_ID = /^[A-Za-z0-9._:-]{1,120}$/
const SITE_DEVICES = ['injection', 'infusion', 'sensor']
const SITE_END_REASONS = ['completed', 'fell_off', 'failed', 'skin_reaction', 'other']
const SITE_CONCERNS = ['lump', 'redness', 'bruise', 'pain', 'itching', 'bleeding', 'leakage']

const problems = (document) => {
  const issues = []
  const bad = (path, message) => issues.push(`${path}: ${message}`)

  if (document.format !== 'sokeri') bad('format', 'must be "sokeri"')
  if (typeof document.version !== 'string' || !VERSION.test(document.version)) {
    bad('version', 'must be a 1.x version string')
  }
  const minor = typeof document.version === 'string' && VERSION.test(document.version)
    ? Number(document.version.split('.')[1])
    : null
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

  if (document.sites !== undefined) {
    if (!Array.isArray(document.sites)) {
      bad('sites', 'must be an array when present')
    } else {
      if (minor !== null && minor < 1) bad('sites', 'needs version 1.1 or later')
      const seenIds = new Set()
      for (const [index, site] of document.sites.entries()) {
        const at = `sites[${index}]`
        if (site.id !== undefined) {
          if (typeof site.id !== 'string' || !SITE_ID.test(site.id)) {
            bad(at, 'id must be 1 to 120 letters, digits, dots, underscores, colons or hyphens')
          } else if (seenIds.has(site.id)) {
            bad(at, 'id is not unique in the file')
          } else {
            seenIds.add(site.id)
          }
        }
        if (!SITE_DEVICES.includes(site.device)) bad(at, 'device must be injection, infusion or sensor')
        if (typeof site.zone !== 'string' || !site.zone.trim() || site.zone.length > 60) {
          bad(at, 'zone must be a non-empty string of at most 60 characters')
        }
        if (typeof site.at !== 'string' || !ISO.test(site.at)) bad(at, 'at must be an ISO 8601 timestamp')
        if (site.end !== undefined && site.end !== null) {
          if (typeof site.end !== 'string' || !ISO.test(site.end)) {
            bad(at, 'end must be an ISO 8601 timestamp')
          } else if (typeof site.at === 'string' && ISO.test(site.at) && Date.parse(site.end) < Date.parse(site.at)) {
            bad(at, 'end is before at')
          }
          if (!SITE_END_REASONS.includes(site.endedBecause)) {
            bad(at, 'endedBecause is required with end and must be a known reason')
          }
        } else if (site.endedBecause !== undefined) {
          bad(at, 'endedBecause is present without end')
        }
        for (const field of ['brand', 'adhesive', 'skinPrep']) {
          if (site[field] !== undefined && (typeof site[field] !== 'string' || site[field].length > 160)) {
            bad(at, `${field} must be a string of at most 160 characters`)
          }
        }
        if (site.needleMm !== undefined) {
          if (typeof site.needleMm !== 'number' || !Number.isFinite(site.needleMm) || site.needleMm <= 0 || site.needleMm > 20) {
            bad(at, 'needleMm must be a number above 0 and at most 20')
          }
        }
        if (site.concerns !== undefined) {
          if (!Array.isArray(site.concerns) || site.concerns.some((concern) => !SITE_CONCERNS.includes(concern))) {
            bad(at, 'concerns must list only lump, redness, bruise, pain, itching, bleeding or leakage')
          }
        }
        if (site.notes !== undefined && (typeof site.notes !== 'string' || site.notes.length > 1000)) {
          bad(at, 'notes must be a string of at most 1000 characters')
        }
        if (site.sample !== undefined && typeof site.sample !== 'boolean') bad(at, 'sample must be true or false')
      }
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
  ['site without a device', (copy) => { delete copy.sites[0].device }],
  ['site end before start', (copy) => { copy.sites[0].end = '2026-12-01T00:00:00Z' }],
  ['site with an end but no reason', (copy) => { delete copy.sites[0].endedBecause }],
  ['site with a reason but no end', (copy) => { copy.sites[2].endedBecause = 'completed' }],
  ['site with an unknown concern', (copy) => { copy.sites[2].concerns = ['magic'] }],
  ['duplicate site id', (copy) => { copy.sites[1].id = copy.sites[0].id }],
  ['sites that are not an array', (copy) => { copy.sites = {} }],
  ['sites in a 1.0 file', (copy) => { copy.version = '1.0' }],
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
