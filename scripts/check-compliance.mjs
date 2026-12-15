#!/usr/bin/env node
/**
 * Regulatory surface, checked rather than promised.
 *
 * The site makes claims about medical-device status, dosing output, privacy and
 * accessibility. A claim that is wrong is worse than no claim, so this fails the
 * build when the published HTML stops matching the regulatory position:
 *
 *   - every tool page states its device status and its own limits;
 *   - the four tools that return dosing-related output say so, and none of them
 *     claims to be outside that category;
 *   - no page repeats the blanket "not a dosing calculator" wording, which was
 *     false for four tools;
 *   - the privacy, disclaimer and accessibility pages exist as plain HTML, carry
 *     a canonical URL, and still contain the disclosures a regulator looks for;
 *   - security.txt parses and has not expired.
 *
 * It reads dist/, so run `npm run build` first.
 */
import { readFile, readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { PAGE_LOCALES, legalPrefix, localeInfo, localePrefix, pageCopy } from './page-copy.mjs'

const DIST = 'dist'
const SITE = 'https://erdalbirinci.github.io/SokeriLabs'
const projects = JSON.parse(await readFile('src/data/projects.json', 'utf8'))

/** Output that supports a decision about a dose is regulated in most markets. */
const DOSING_OUTPUT = new Set(['sokerisport', 'sokerijet', 'sokerishield', 'sokeritune'])

const failures = []
const fail = (message) => failures.push(message)

const read = async (path) => {
  try {
    return await readFile(join(DIST, path), 'utf8')
  } catch {
    fail(`${path} is missing from dist`)
    return null
  }
}

const exists = async (path) => {
  try {
    return (await stat(join(DIST, path))).isFile()
  } catch {
    return false
  }
}

const escapeHtml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

const text = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()

// Wording that was published while four tools returned dosing-related output.
// It is false as a blanket claim, so it must not come back.
const FORBIDDEN = [
  'not a dosing calculator',
  'none gives dosing advice',
  'no tool gives dosing advice',
  'none is intended to diagnose, prevent, monitor',
]

/* ---------------------------------------------------------------- tool pages */

for (const project of projects) {
  const path = `tools/${project.id}/index.html`
  const html = await read(path)
  if (!html) continue
  const page = text(html)

  if (!html.includes(`<link rel="canonical" href="${SITE}/tools/${project.id}/" />`)) {
    fail(`${project.id}: no canonical URL`)
  }

  // Device status is stated on every page, in the same words, from the builder.
  if (!page.includes('Device status Not CE-marked, UKCA-marked or FDA-cleared')) {
    fail(`${project.id}: the device-status row is missing or has drifted`)
  }

  // The tool's own limit, verbatim from the data that also feeds the hub modal.
  const safety = text(escapeHtml(project.safety))
  if (!page.includes(safety)) fail(`${project.id}: the "Limits" box does not carry the data's safety text`)

  for (const target of ['privacy.html', 'disclaimer.html', 'accessibility.html']) {
    if (!html.includes(target)) fail(`${project.id}: does not link ${target}`)
  }

  // GitHub Pages answers 404 for any path beginning with a dot, so a link to
  // /.well-known/security.txt is broken in production even though the file is
  // in the artifact. The root copy is the one that resolves.
  if (html.includes('.well-known/security.txt')) {
    fail(`${project.id}: links /.well-known/security.txt, which GitHub Pages does not serve`)
  }

  if (!/(no CE mark|not CE-marked)/i.test(page) || !/FDA/.test(page)) {
    fail(`${project.id}: the footer does not state the CE and FDA position`)
  }

  if (DOSING_OUTPUT.has(project.id)) {
    if (!/dose|dosing|basal|insulin/i.test(project.safety)) {
      fail(`${project.id}: returns dosing-related output but its safety text does not say so`)
    }
    if (/not a dosing calculator|does not suggest a dose|no dosing advice/i.test(page)) {
      fail(`${project.id}: claims not to give dosing-related output while it does`)
    }
  }

  if (!DOSING_OUTPUT.has(project.id) && !project.safety) {
    fail(`${project.id}: a tool without dosing output still needs its limits stated`)
  }
}

/* -------------------------------------------------------- translated tool pages */

// Every translated page carries the same claims as the English one. A
// translation that dropped the limits box or the device status would be a page
// a visitor cannot rely on, so each language is read here too. The legal links
// point at that language's documents, or at the English ones it borrows.
const DOSING_WORDS = {
  tr: /doz|bazal|insülin/i,
  es: /dosis|basal|pauta|insulina/i,
  de: /dosis|basal|insulin/i,
  fr: /dose|basal|insuline/i,
  pt: /dose|basal|insulina/i,
}

for (const locale of PAGE_LOCALES) {
  if (locale === 'en') continue
  const info = localeInfo(locale)
  const copy = pageCopy(locale)
  const prefix = localePrefix(locale)
  const legal = legalPrefix(locale)
  const projectsCopy = JSON.parse(await readFile(`src/data/projects.${locale}.json`, 'utf8'))

  for (const [index, project] of projects.entries()) {
    const path = `${prefix}tools/${project.id}/index.html`
    const html = await read(path)
    if (!html) continue
    const page = text(html)
    const projectCopy = projectsCopy[index]

    if (!html.includes(`<html lang="${info.htmlLang}">`)) {
      fail(`${path}: no ${info.htmlLang} language declaration`)
    }
    if (!html.includes(`<link rel="canonical" href="${SITE}/${prefix}tools/${project.id}/" />`)) {
      fail(`${path}: no canonical URL`)
    }
    if (!html.includes('hreflang="en"')) fail(`${path}: no link to the English page`)
    if (!page.includes(escapeHtml(copy.deviceStatus))) fail(`${path}: the device-status row is missing`)
    if (!projectCopy || !projectCopy.safety) {
      fail(`${path}: projects.${locale}.json has no safety text for the tool`)
    } else if (!page.includes(text(escapeHtml(projectCopy.safety)))) {
      fail(`${path}: the limits box does not carry the ${info.english} safety text`)
    }
    for (const target of [`${legal}privacy.html`, `${legal}disclaimer.html`, `${legal}accessibility.html`]) {
      if (!html.includes(target)) fail(`${path}: does not link ${target}`)
    }
    if (!/CE/.test(page) || !/FDA/.test(page)) {
      fail(`${path}: the footer does not state the CE and FDA position`)
    }
    if (DOSING_OUTPUT.has(project.id) && !DOSING_WORDS[locale]?.test(projectCopy.safety ?? '')) {
      fail(`${path}: returns dosing-related output but its ${info.english} safety text does not say so`)
    }
  }
}

/* ------------------------------------------------------------- hub and legal */

// The hub is a React shell: its links and copy are in the bundle, not in
// dist/index.html, so the source that produces them is what gets read.
const HUB_SOURCES = [
  ...PAGE_LOCALES.map((locale) => `src/i18n/${locale}.json`),
  'src/components/Footer.tsx',
  'src/components/System.tsx',
  'src/components/Approach.tsx',
  'src/components/Closing.tsx',
  'src/components/Mission.tsx',
  'src/components/Hero.tsx',
  'src/data/projects.json',
]

let footer = ''
for (const path of HUB_SOURCES) {
  let source
  try {
    source = await readFile(path, 'utf8')
  } catch {
    fail(`${path} is missing, so the hub copy cannot be checked`)
    continue
  }
  if (path.endsWith('Footer.tsx')) footer = source
  for (const phrase of FORBIDDEN) {
    if (source.toLowerCase().includes(phrase)) fail(`${path} still says "${phrase}"`)
  }
}

for (const target of ['disclaimer.html', 'privacy.html', 'accessibility.html']) {
  if (!footer.includes(target)) fail(`the footer does not link ${target}`)
}

const LEGAL = {
  'privacy.html': [
    ['the controller', /Erdal Birinci/],
    ['a contact address', /mailto:/],
    ['a legal basis', /Art\. 6\(1\)\(f\) GDPR|legitimate interest/],
    ['retention', /Retention/],
    ['transfers outside the EU/EEA', /outside the EU\/EEA|GitHub Pages/],
    ['the GDPR rights', /Art\. 15/],
    ['the complaint route', /supervisory authority/],
    ['non-EU rights', /CCPA|UK GDPR/],
    ['a security route', /security\.txt/],
    ['the device position', /CE mark/],
    // The counter is the one thing that stores something on a visitor's device,
    // so the notice must name the cookie and its retention.
    ['the visit counter', /sokeri-visitor/],
    ['the counter retention', /90 days/],
    // A first-party measurement cookie is a choice, not a given: the notice names
    // the refusal cookie and carries the control that sets it.
    ['the counter opt-out', /sokeri-optout/],
    ['the opt-out control', /data-counter-toggle/],
  ],
  'disclaimer.html': [
    ['MDR', /2017\/745/],
    ['the FDA', /Food and Drug Administration/],
    ['the four dosing-related tools', /SokeriSport/],
    ['clinical review status', /clinically reviewed/],
    ['emergency guidance', /emergency number/],
    ['HIPAA position', /HIPAA/],
    ['the limits of the warranty clause', /cannot be excluded by law/],
    ['governing law', /Finnish law/],
    ['a safety-report route', /Safety%20report|safety report/i],
  ],
  'accessibility.html': [
    ['the target standard', /WCAG 2\.2/],
    ['a conformance status', /partially conforms/],
    ['the harmonised standard', /EN 301 549/],
    ['known failures', /Known failures/],
    ['a feedback route', /mailto:/],
    ['a date and a review cadence', /Statement date:.*Next review:/s],
  ],
}

for (const [file, checks] of Object.entries(LEGAL)) {
  const html = await read(file)
  if (!html) continue
  if (!html.includes(`<link rel="canonical" href="${SITE}/${file}" />`)) fail(`${file}: no canonical URL`)
  if (!/<html lang="en">/.test(html)) fail(`${file}: no language declaration`)
  if (html.includes('.well-known/security.txt')) {
    fail(`${file}: links /.well-known/security.txt, which GitHub Pages does not serve`)
  }
  for (const [label, pattern] of checks) {
    // Matched against the markup, not the visible text: a contact route lives in
    // a mailto: href, which stripping tags would remove.
    if (!pattern.test(html)) fail(`${file}: ${label} is no longer stated`)
  }
}

// A translation and a print sheet carry the same claims as the page they come
// from, so they are checked for the same load-bearing sentences.
const DERIVED = {
  'tr/disclaimer.html': [
    ['the MDR', /2017\/745/],
    ['the FDA', /FDA/],
    ['the emergency route', /acil numarayı/],
    ['the dosing-output tools', /SokeriShield/],
  ],
  'tr/privacy.html': [
    ['the controller', /Erdal Birinci/],
    ['a contact address', /mailto:/],
    ['a legal basis', /GDPR/],
    ['retention', /Saklama/],
    ['transfers outside the EU/EEA', /GitHub Pages/],
    ['the GDPR rights', /md\. 15/],
    ['the complaint route', /şikâyet/],
    ['non-EU rights', /UK GDPR/],
    ['a security route', /security\.txt/],
    ['the device position', /CE işareti/],
    ['the visit counter', /sokeri-visitor/],
    ['the counter retention', /90 gün/],
    ['the counter opt-out', /sokeri-optout/],
    ['the opt-out control', /data-counter-toggle/],
  ],
  'tr/accessibility.html': [
    ['the target standard', /WCAG 2\.2/],
    ['a conformance status', /kısmen uyumlu/],
    ['the harmonised standard', /EN 301 549/],
    ['known failures', /Bilinen hatalar/],
    ['a feedback route', /mailto:/],
    ['a date and a review cadence', /Beyan tarihi:.*Sonraki inceleme:/s],
  ],
  'clinic/one-pager.html': [
    ['the device status', /certified medical device/i],
    ['the MDR', /2017\/745/],
    ['the FDA', /FDA/],
    ['the data position', /Data stays/i],
  ],
  'tr/clinic/one-pager.html': [
    ['the device status', /sertifikalı bir tıbbi cihaz değildir/i],
    ['the MDR', /2017\/745/],
    ['the FDA', /FDA/],
    ['the data position', /Veri nerede kalır/i],
  ],
};

for (const [file, checks] of Object.entries(DERIVED)) {
  const html = await read(file);
  if (!html) continue;
  if (!html.includes(`<link rel="canonical" href="${SITE}/${file}" />`)) {
    fail(`${file}: no canonical URL`);
  }
  for (const [label, pattern] of checks) {
    if (!pattern.test(html)) fail(`${file}: ${label} is no longer stated`);
  }
}

/* ------------------------------------------------------- translated privacy */

// The counter is described in all six privacy notices, not only the English
// one. A translation that drops the cookie name, the refusal cookie or the
// button that sets it would still look like a privacy notice while telling the
// reader less than the binding text does.
const COUNTER_TERMS = [
  ['the visit counter cookie', /sokeri-visitor/],
  ['the counter opt-out cookie', /sokeri-optout/],
  ['the opt-out control', /data-counter-toggle/],
  ['the retention window in days', /90/],
  ['a contact address', /mailto:/],
  ['a security route', /security\.txt/],
]
for (const locale of PAGE_LOCALES) {
  const path = `${localePrefix(locale)}privacy.html`
  const html = await read(path)
  if (!html) continue
  for (const [label, pattern] of COUNTER_TERMS) {
    if (!pattern.test(html)) fail(`${path}: ${label} is no longer stated`)
  }
}

/* ---------------------------------------------------------- clinic one-pager */

// The one-pager is a hand-out a person prints; it cannot import projects.json, so
// its table is the one place where a new tool, a renamed one or a reordered family
// goes silently stale. Compare it against the data that builds the hub.
{
  const html = await read('clinic/one-pager.html')
  if (html) {
    const rows = [...html.matchAll(/<tr>([\s\S]*?)<\/tr>/g)]
      .map((match) => [...match[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((cell) => text(cell[1])))
      .filter((cells) => cells.length === 4)

    const listed = rows.map((cells) => cells[0])
    const expected = projects.map((project) => project.name)

    if (listed.join('|') !== expected.join('|')) {
      const at = expected.findIndex((name, index) => listed[index] !== name)
      fail(
        `clinic/one-pager.html: the table no longer matches projects.json — position ${at + 1} is "${
          listed[at] ?? 'nothing'
        }", the data says "${expected[at] ?? 'nothing'}"`,
      )
    }

    for (const project of projects) {
      const cells = rows.find((row) => row[0] === project.name)
      if (!cells) {
        fail(`clinic/one-pager.html: ${project.name} has no row, so a printed page would omit it`)
        continue
      }
      for (const [index, label] of ['Does', 'Does not', 'Data stays'].entries()) {
        if (!cells[index + 1]) fail(`clinic/one-pager.html: ${project.name} has an empty "${label}" cell`)
      }
      if (DOSING_OUTPUT.has(project.id) && !/dose|dosing|bolus|basal|prescri/i.test(cells[2])) {
        fail(`clinic/one-pager.html: ${project.name} returns dosing-related output but its "Does not" cell does not say so`)
      }
    }
  }
}

/* ------------------------------------------------------------ donate button */

// The hub is a React bundle, so the donate address lives in src/data/contact.ts
// and in the built JavaScript, never in dist/index.html. A broken address, an
// empty string or a rebuild that dropped the button would leave three buttons
// that point nowhere, and nothing else in the build would notice. The privacy
// notice is checked for the same reason: a payment page that the notice does
// not mention is a disclosure that has gone missing.
{
  const source = await readFile('src/data/contact.ts', 'utf8')
  const donate = source.match(/donate:\s*'([^']+)'/)?.[1] ?? ''

  if (!donate) {
    fail('src/data/contact.ts has no donate address, so every donate button hides itself')
  } else {
    if (!/^https:\/\/[a-z]+\.stripe\.com\/\S+$/.test(donate)) {
      fail(`the donate address is not a Stripe payment link: ${donate}`)
    }

    const assetsDir = join(DIST, 'assets')
    const scripts = (await readdir(assetsDir).catch(() => [])).filter((name) => name.endsWith('.js'))
    const bundle = (
      await Promise.all(scripts.map((name) => readFile(join(assetsDir, name), 'utf8')))
    ).join('\n')

    if (!scripts.length) fail('dist/assets has no JavaScript, so the donate button was never built')
    else if (!bundle.includes(donate)) {
      fail(`the published bundle does not carry the donate address ${donate}, so the button goes nowhere`)
    }
  }

  const privacy = await read('privacy.html')
  if (privacy) {
    const page = text(privacy)
    if (!page.includes('Donations. The Donate button is a plain link')) {
      fail('privacy.html: the paragraph that explains the donate button is gone')
    }
    if (!/Donations\.[^.]*?Stripe/s.test(page)) {
      fail('privacy.html: the donations paragraph no longer says that Stripe takes the payment')
    }
  }
}

/* ----------------------------------------------------------------- security */

for (const path of ['.well-known/security.txt', 'security.txt']) {
  if (!(await exists(path))) {
    fail(`${path} is missing, so there is no published disclosure route`)
    continue
  }
  const body = await readFile(join(DIST, path), 'utf8')
  if (!/^Contact: mailto:/m.test(body)) fail(`${path}: no Contact field`)
  if (!/^Expires: \d{4}-\d{2}-\d{2}T/m.test(body)) {
    fail(`${path}: no valid Expires field`)
    continue
  }
  const expires = new Date(body.match(/^Expires: (.+)$/m)[1])
  if (Number.isNaN(expires.valueOf())) fail(`${path}: Expires is not a date`)
  else if (expires < new Date()) fail(`${path}: expired on ${expires.toISOString().slice(0, 10)}`)
}

/* ------------------------------------------------------------------- result */

if (failures.length) {
  console.error('The published site no longer matches the regulatory position:')
  for (const failure of failures) console.error(`  - ${failure}`)
  process.exit(1)
}

console.log(
  `${projects.length} tool pages state their device status and limits; the privacy, disclaimer and accessibility pages carry every required disclosure; the donate button still carries its Stripe address and the privacy page still explains it; security.txt is current.`,
)
