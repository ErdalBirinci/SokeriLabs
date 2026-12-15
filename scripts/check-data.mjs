#!/usr/bin/env node
/**
 * `projects.json` feeds the hub, the modal, seventeen static pages in six languages, the changelog,
 * the sitemap and the share cards. A missing or mistyped field is only visible
 * as a blank space on one page, so the shape is checked here before a build can
 * publish it. This is a schema check, not a style check: it does not judge copy.
 */
import { readdir, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { numberWord } from './tool-count.mjs'

const projects = JSON.parse(await readFile('src/data/projects.json', 'utf8'))
const categories = JSON.parse(await readFile('src/data/categories.json', 'utf8'))
const versions = JSON.parse(await readFile('public/versions.json', 'utf8')).tools
const limits = JSON.parse(await readFile('src/data/limits.json', 'utf8'))
const groups = new Set(['browser', 'android', 'installable', 'offline'])
const failures = []
const fail = (id, message) => failures.push(`${id}: ${message}`)

const isText = (value) => typeof value === 'string' && value.trim().length > 0
const isUrl = (value) => {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}
const isDay = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)

const fileExists = async (path) => {
  try {
    return (await stat(path)).isFile()
  } catch {
    return false
  }
}

if (!Array.isArray(categories) || categories.length === 0) failures.push('categories.json must be a non-empty array')
for (const [index, category] of (categories ?? []).entries()) {
  if (!/^[a-z][a-z0-9-]*$/.test(category.id ?? '')) failures.push(`categories.json[${index}]: id must be kebab-case`)
  if (!isText(category.label)) failures.push(`categories.json[${index}]: label is required`)
  if (!isText(category.blurb)) failures.push(`categories.json[${index}]: blurb is required`)
}
if (new Set(categories.map((category) => category.id)).size !== categories.length) {
  failures.push('categories.json: an id is used twice')
}

if (!Array.isArray(projects) || projects.length === 0) {
  failures.push('projects.json must be a non-empty array')
}

const ids = new Set()
for (const project of projects) {
  const id = project.id ?? '(no id)'
  if (!/^[a-z][a-z0-9-]*$/.test(project.id ?? '')) fail(id, 'id must be kebab-case')
  if (ids.has(project.id)) fail(id, 'id is used twice')
  ids.add(project.id)
  if (!/^\d{2}$/.test(project.index ?? '')) fail(id, 'index must be two digits')
  for (const field of ['name', 'discipline', 'platform', 'tagline', 'safety', 'description', 'storage', 'leavesDevice']) {
    if (!isText(project[field])) fail(id, `${field} is required`)
  }
  if (!/^#[0-9A-F]{6}$/i.test(project.accent ?? '')) fail(id, 'accent must be a hex colour')
  if (!/^rgba\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*0?\.\d+\s*\)$/.test(project.accentSoft ?? '')) {
    fail(id, 'accentSoft must be an rgba() colour')
  }
  for (const field of ['live', 'repo', 'tryLink', 'docsLink']) {
    if (!isUrl(project[field])) fail(id, `${field} must be an https URL`)
  }
  if (!project.repo?.startsWith('https://github.com/')) fail(id, 'repo must be a GitHub URL')
  if (!Array.isArray(project.features) || project.features.length < 3 || !project.features.every(isText)) {
    fail(id, 'features needs at least three non-empty strings')
  }
  if (!Array.isArray(project.tags) || project.tags.length < 2 || !project.tags.every(isText)) {
    fail(id, 'tags needs at least two non-empty strings')
  }
  if (project.licence !== null && project.licence !== 'MIT') fail(id, 'licence must be "MIT" or null')
  if (!Number.isFinite(project.moment?.hour) || project.moment.hour < 0 || project.moment.hour >= 24) {
    fail(id, 'moment.hour must be between 0 and 24')
  }
  if (!isText(project.moment?.note)) fail(id, 'moment.note is required')
  if (!Array.isArray(project.groups) || !project.groups.length || !project.groups.every((group) => groups.has(group))) {
    fail(id, `groups must use ${[...groups].join(', ')}`)
  }
  if (new Set(project.groups).size !== project.groups.length) fail(id, 'a group is listed twice')
  if (!Array.isArray(project.categories) || !project.categories.every((category) => typeof category === 'string')) {
    fail(id, 'categories must be a list of ids')
  }
  if (!Array.isArray(project.preview) || !project.preview.length) fail(id, 'preview needs at least one screenshot')
  for (const shot of project.preview ?? []) {
    if (!isText(shot.file) || !/\.(?:webp|png|jpe?g)$/.test(shot.file)) fail(id, 'a preview file must be an image name')
    else if (!(await fileExists(join('public/preview', shot.file)))) fail(id, `preview/${shot.file} does not exist`)
    if (!isText(shot.caption)) fail(id, 'every preview needs a caption')
  }
  const entry = versions[project.id]
  if (!entry) continue
  if (entry.version !== null && !/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(entry.version)) {
    fail(id, 'versions.json version is not semver')
  }
  if (entry.updated !== null && !isDay(entry.updated)) {
    fail(id, 'versions.json updated must be YYYY-MM-DD')
  }
}

for (const project of projects) {
  if (!isText(limits[project.id])) fail(project.id, 'limits.json needs one short limit sentence')
}
for (const id of Object.keys(limits)) {
  if (!ids.has(id)) failures.push(`limits.json: "${id}" is not a project`)
}

// Every tool whose output is a dose-ish figure names the document behind its
// numbers, the year of that document and the day it was last checked.
const sources = JSON.parse(await readFile('src/data/sources.json', 'utf8')).tools ?? {}
for (const id of ['sokerisport', 'sokerijet', 'sokerishield', 'sokeritune', 'hypotimer']) {
  if (!sources[id]) failures.push(`sources.json: ${id} needs the sources of its numbers`)
}
for (const [id, entry] of Object.entries(sources)) {
  if (!ids.has(id)) failures.push(`sources.json: "${id}" is not a project`)
  if (!isDay(entry.reviewed)) fail(id, 'sources.json needs a reviewed date as YYYY-MM-DD')
  if (entry.kind !== 'guideline' && entry.kind !== 'own') {
    fail(id, 'sources.json kind must be "guideline" or "own"')
  }
  if (!Array.isArray(entry.sources) || entry.sources.length === 0) {
    fail(id, 'sources.json needs at least one source')
    continue
  }
  for (const source of entry.sources) {
    if (!isText(source.name)) fail(id, 'every source needs a name')
    if (source.expect !== undefined && !isText(source.expect)) {
      fail(id, 'sources.json expect must be text when it is given')
    }
    if (!Number.isInteger(source.year) || source.year < 1900 || source.year > 2100) {
      fail(id, 'every source needs a year as a number')
    }
    if (!/^https:\/\//.test(source.url ?? '')) fail(id, 'every source needs an https address')
  }
}

// Numbers the README states in words have drifted before (a preview count and a
// licence count went stale). They are read from the data here instead of being
// remembered, so adding a tool fails until the README matches it.
{
  const readme = await readFile('README.md', 'utf8')
  const count = numberWord(projects.length)
  const mit = projects.filter((project) => project.licence === 'MIT').length
  const mitPhrase = mit === projects.length ? 'all of them MIT-licensed' : `${numberWord(mit)} of them MIT-licensed`
  if (!readme.includes(`${count} independent, free tools (${mitPhrase})`)) {
    failures.push(`README.md: the head line must say "${count} independent, free tools (${mitPhrase})"`)
  }
  const tableRows = readme.split(/\r?\n/).filter((line) => /^\| \d{2} \| \*\*/.test(line)).length
  if (tableRows !== projects.length) {
    failures.push(`README.md: the tool table has ${tableRows} rows; projects.json has ${projects.length}`)
  }
  const previews = (await readdir('public/preview')).filter((name) => /\.(?:webp|png|jpe?g)$/.test(name)).length
  if (!readme.includes(`${previews} WebP files`)) {
    failures.push(`README.md: the preview list must say "${previews} WebP files"`)
  }
  if (!readme.includes(`the ${count} link previews add`)) {
    failures.push(`README.md: the link preview line must say "the ${count} link previews add"`)
  }
  const cards = (await readdir('public/share')).filter((name) => name.endsWith('.jpg')).length
  if (cards !== projects.length) {
    failures.push(`public/share has ${cards} cards; projects.json has ${projects.length}`)
  }
}

if (failures.length) {
  console.error('The project data does not match the schema:')
  for (const failure of failures) console.error(`  - ${failure}`)
  process.exit(1)
}

console.log(`${projects.length} tools and ${categories.length} categories match the data schema.`)
