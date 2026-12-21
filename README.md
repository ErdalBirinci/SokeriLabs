# Sokeri Labs

**Small tools for type 1 diabetes, none of them a server.**

The marketing site for nineteen independent, free tools (seventeen of them MIT-licensed): an Android Auto cockpit, a browser
extension, an exercise planner, a meal memory, a clinic report, a day you can replay, an emergency lock
screen with an offline NFC medical ID, a time-zone basal planner, a paediatric sick-day check, a
counterfactual tuning lab, a Web Bluetooth meter reader, a peer-to-peer follower, a sonified CGM, a cycle map,
a restaurant menu reader, a body-map site log, a low-glucose episode timer, a pregnancy glucose viewer and a
printable activity site for young children. A static site: one long hub page, a generated page for every tool, and no accounts, no
analytics and no backend.

- **Live site:** https://erdalbirinci.github.io/SokeriLabs/
- **Privacy, legal and accessibility notice:** https://erdalbirinci.github.io/SokeriLabs/privacy.html
- **Status:** deployed by GitHub Actions on every push to `main`

<p align="center">
  <img src="docs/screenshots/hero.png" alt="The Sokeri Labs home page: a headline reading Small tools for type 1. Not one of them phones home, next to three layered interface stills from SokeriJet, SokeriSynth and SokeriCycle. Under the headline sit See every tool, Find your tool and a green Donate button, then the counters 19 tools, 00 accounts, 00 own servers and MIT licence." width="880">
</p>

---

## Contents

- [What this is](#what-this-is)
- [The tools](#the-tools)
- [The page, section by section](#the-page-section-by-section)
- [Tool pages](#tool-pages)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Deployment](#deployment)
- [Editing the content](#editing-the-content)
- [Languages](#languages)
- [Design system](#design-system)
- [Privacy and compliance](#privacy-and-compliance)
- [Accessibility](#accessibility)
- [Browser support](#browser-support)
- [Licence](#licence)

---

## What this is

A single-page site that introduces separate projects and lets a visitor work out which one to start
with. It is deliberately not a product: there is no sign-up, no dashboard, no server, no database and
no profile of a visitor. The one measurement is a cookieless page counter, and the publisher's own
dashboard for it is a hidden page built at deploy time.

Everything the page states about the tools is a claim about the tools themselves — an Android Auto app
that reads the CGM notification, a Manifest V3 extension, installable PWAs, a browser-only report
generator, a plain-HTML simulation and an emergency lock screen. The site never implies medical function:
each tool is described as *not* a certified medical device (no CE mark, no UKCA mark, no FDA clearance), the four that return dosing-related output say so, and the footer repeats the position.

**What it is not:** a certified medical device, a prescription, medical advice, or a place to enter health
data. Nothing you type anywhere on this site is collected or transmitted. Four tools (SokeriSport,
SokeriJet, SokeriShield, SokeriTune) do return dosing-related estimates; `public/disclaimer.html` sets out
what that means and why they are not certified as devices.

## The tools

| # | Tool | The moment it owns | Runs on | Data stays | Links |
| --- | --- | --- | --- | --- | --- |
| 01 | **SokeriPilot** | Behind the wheel | Android 8.0+ · Android Auto | Phone storage (network only if you add Nightscout) | [site](https://erdalbirinci.github.io/SokeriPilot/) · [repo](https://github.com/ErdalBirinci/SokeriPilot) |
| 02 | **SokeriExtension** | A glance in the browser | Chrome MV3 · Libre & Dexcom | `chrome.storage` | [site](https://erdalbirinci.github.io/SokeriExtension/) · [repo](https://github.com/ErdalBirinci/SokeriExtension) |
| 03 | **SokeriSport** | Before training | Installable PWA, offline | `localStorage` | [site](https://erdalbirinci.github.io/SokeriSport/) · [repo](https://github.com/ErdalBirinci/SokeriSport) |
| 04 | **SokeriPlate** | The fourth hour of a meal | React · IndexedDB · PWA | IndexedDB | [site](https://erdalbirinci.github.io/SokeriPlate/) · [repo](https://github.com/ErdalBirinci/SokeriPlate) |
| 05 | **SokeriReport** | Before an appointment | Browser, no install | Memory, cleared with the tab | [site](https://erdalbirinci.github.io/SokeriReport/) · [repo](https://github.com/ErdalBirinci/SokeriReport) |
| 06 | **SokeriQuest** | Learning the day in advance | Plain HTML/CSS/JS, offline | `localStorage` | [site](https://erdalbirinci.github.io/SokeriQuest/) · [repo](https://github.com/ErdalBirinci/SokeriQuest) |
| 07 | **SokeriID** | The minute you cannot speak for yourself | React · Canvas · Web NFC | `localStorage` | [site](https://erdalbirinci.github.io/SokeriID/) · [repo](https://github.com/ErdalBirinci/SokeriID) |
| 08 | **SokeriJet** | A flight across time zones | Browser, installable, offline | `localStorage` | [site](https://erdalbirinci.github.io/SokeriJet/) · [repo](https://github.com/ErdalBirinci/SokeriJet) |
| 09 | **SokeriShield** | A sick day, at 3 a.m. | Web app, offline, not clinically reviewed | `localStorage` | [site](https://erdalbirinci.github.io/SokeriShield/) · [repo](https://github.com/ErdalBirinci/SokeriShield) |
| 10 | **SokeriTune** | Testing a ratio before living it | React · pharmacokinetic model | Memory, settings in `localStorage` | [site](https://erdalbirinci.github.io/SokeriTune/) · [repo](https://github.com/ErdalBirinci/SokeriTune) |
| 11 | **SokeriBLE** | Getting a meter's own history out | Web Bluetooth · GATT `0x1808` | Memory, exported as CSV or JSON | [site](https://erdalbirinci.github.io/SokeriBLE/) · [repo](https://github.com/ErdalBirinci/SokeriBLE) |
| 12 | **SokeriPeer** | Letting someone follow along | WebRTC, no server | Memory only | [site](https://erdalbirinci.github.io/SokeriPeer/) · [repo](https://github.com/ErdalBirinci/SokeriPeer) |
| 13 | **SokeriSynth** | Hearing the trend instead of watching it | Web Audio, installable PWA | `localStorage` for settings | [site](https://erdalbirinci.github.io/SokeriSynth/) · [repo](https://github.com/ErdalBirinci/SokeriSynth) |
| 14 | **SokeriCycle** | The days insulin needs rise | React · encrypted local vault | AES-256-GCM vault in the browser | [site](https://erdalbirinci.github.io/SokeriCycle/) · [repo](https://github.com/ErdalBirinci/SokeriCycle) |
| 15 | **SokeriMenu** | Reading a menu before you order | Installable PWA · local OCR | IndexedDB | [site](https://erdalbirinci.github.io/SokeriMenu/) · [repo](https://github.com/ErdalBirinci/SokeriMenu) |
| 16 | **Hypo Timer** | The first minutes of a low | Installable PWA, offline, six languages | `localStorage` | [site](https://erdalbirinci.github.io/hypo-timer/) · [repo](https://github.com/ErdalBirinci/hypo-timer) |
| 17 | **SokeriMap** | Where the last injection, set or sensor went | Installable PWA, offline | IndexedDB, `localStorage` backup | [site](https://erdalbirinci.github.io/SokeriMap/) · [repo](https://github.com/ErdalBirinci/SokeriMap) |
| 18 | **SokeriPregnant** | Glucose in pregnancy, before a check | Installable PWA, offline | IndexedDB, `localStorage` fallback | [site](https://erdalbirinci.github.io/SokeriPregnant/) · [repo](https://github.com/ErdalBirinci/SokeriPregnant) |
| 19 | **Sokeri Kids** | A quiet afternoon for young children | Installable PWA, offline, seven languages | `localStorage` | [site](https://erdalbirinci.github.io/SokeriKids/) · [repo](https://github.com/ErdalBirinci/SokeriKids) |

This repository contains only the marketing site. Each tool lives in its own repository and is deployed to
its own GitHub Pages address.

### Find by need

A visitor usually arrives with a problem, not a product name, so the shelf is also indexed by what type 1
makes hard: **glucose and monitoring**, **food and nutrition**, **exercise and activity**, **daily life and
organisation**, **safety and emergency**, and **learning and education**. A tool can answer more than one,
and the mapping is data rather than copy: `src/data/categories.json` defines the six categories (id, label,
a one-line blurb) and each record in `src/data/projects.json` lists the categories it answers in
`categories`.

The search box is local and forgiving: it matches a name, a tag, a category label or a word from the
description, accepts a prefix, one or two typos and a small synonym list (`workout` finds the exercise
planner), and never sends the query anywhere. The rules live in `src/lib/search.ts`.

The explorer above the grid derives its counts from that list, narrows the same cards, keeps the choice in
the URL (`?need=food`, combinable with `?filter=offline` and `?q=`), and repeats the categories on every
card, in the preview dialog and on the generated tool page. `npm run check:pages` fails when a tool has no
category, names one that does not exist, repeats one, or when a category ends up with no tools — an empty
filter is a silent dead end in the browser.

## The page, section by section

| Section | Anchor | What happens there | Component |
| --- | --- | --- | --- |
| Hero | `#top` | Headline, two calls to action, three layered interface stills that open their tools, a meta row (the tool count, `00 accounts`, `00 servers`, `MIT`), and a strip linking all nineteen tools | `Hero.tsx` |
| 01 — The idea | `#mission` | The problem statement and three commitments: no account, numbers you can argue with, free, with public source and a stated licence | `Mission.tsx` |
| 02 — Find your tool | `#finder` | An interactive three-question matcher (moment, goal, device) that scores the tools, names a runner-up, allows a question to be skipped and puts the answers in the URL so the result can be shared | `ToolFinder.tsx`, `data/toolFinder.ts` |
| 03 — Starting paths | `#paths` | Six situations (newly diagnosed, parent or partner, frequent traveller, an appointment, pregnancy, a young child) with three ordered tools each, a one-line reason per step, direct links to the live sites, and a device check that reports what this browser can do without a request or storage | `Paths.tsx`, `DeviceCheck.tsx`, `data/paths.ts`, `lib/capabilities.ts` |
| 04 — The tools | `#projects` | A problem explorer (six categories, counts derived from the registry, the choice in the URL), a six-band day map placing every tool at its hour, a filter and search row with its state in the URL, a comfortable/compact switch and a print stylesheet, then one card per tool — the whole card opens a preview dialog, and each card links to the tool's own page | `Projects.tsx`, `CategoryExplorer.tsx`, `MomentMap.tsx`, `ProjectCard.tsx`, `ProjectModal.tsx`, `Latest.tsx` |
| 05 — The spine | `#system` | Three shared privacy rules, a two-column "where the data lives" ledger for all nineteen tools, and a demo time-in-range chart you can drag | `System.tsx`, `TIRChart.tsx`, `DataMatrix.tsx` |
| 06 — The principles | `#approach` | Five habits the tools share: privacy as architecture, deterministic over clever, confidence as a sample size, alerts that earn an interruption, limits stated out loud | `Approach.tsx` |
| 07 — Contact | `#contact` | Closing statement, contact links, licence and the "not a medical device" note | `Closing.tsx` |
| Footer | — | The tool links, the legal paragraph, the privacy notice link | `Footer.tsx` |

One detail worth knowing if you touch the layout: the project modal is a native `<dialog>`, labelled by
the tool's own heading, with gallery arrows, dots, swipe on touch, a counter, preloaded neighbours, zoom on
click, Escape handling that closes the zoom first and the dialog second, and focus returned to the card
that opened it.

The open preview is part of the URL: opening a card writes `?tool=<id>` and closing it removes the
parameter. `?tool=sokerijet` therefore opens SokeriJet from a chat or a note, and the filter, need and
search parameters are kept beside it.

## Tool pages

Every tool has a static page beside the hub, written by `scripts/build-pages.mjs` at the end of
`npm run build` from the same `src/data/projects.json`:

- `dist/tools/<id>/index.html` — the tool's own title, tagline, three screenshots, description, features,
  a data table (the categories it answers, stored in, leaves the device, live-check date when one has
  been recorded, version, and the licence its repository publishes), links to the app and repository,
  `SoftwareApplication` structured data, and its own `og:image` from `public/share/<name>.jpg`, the tool name in lower case (for example `sokerimap.jpg`).
- `dist/tools/index.html` — all nineteen, one line each, for anyone who prefers a list to a grid.
- `dist/changelog/index.html` — every tool's published version and the date its repository last moved,
  read from `public/versions.json`, each row linking to that repository's releases. It lists what is
  published and nothing else: no planned items, features or dates are invented.
- `dist/sitemap.xml` and an `ItemList` in the hub's `<head>` — the machine-readable version of the same list.

The pages are plain HTML that links the built stylesheet: they render without JavaScript, share as their
own link, and keep the hub's design. `npm run check:pages` verifies that the nineteen pages and the
changelog exist, use the current hashed stylesheet, reference their screenshots and share cards, carry
their categories, match the live-check record and appear in the sitemap.

## Screenshots

A short tour of the home page, from the hero to the cards, recorded before Hypo Timer and SokeriMap joined
([`docs/media/tour.mp4`](docs/media/tour.mp4)):

<p align="center">
  <a href="docs/media/tour.mp4">
    <img src="docs/media/tour.png" alt="A frame from the tour video: the hero headline Small tools for type 1. Not one of them phones home, with three layered app stills on the right and the counters 15 tools, 00 accounts, 00 servers, MIT licence along the bottom. The clip predates the two newest tools." width="880">
  </a>
</p>

The matcher — three questions, one tool to start with, no account:

<p align="center">
  <img src="docs/screenshots/finder.png" alt="The Find your tool section: a card asking Where does type 1 ask the most of you, with nine answer buttons." width="880">
</p>

The same shelf indexed by problem — six categories, with counts derived from the registry:

<p align="center">
  <img src="docs/screenshots/needs.png" alt="The problem explorer: the heading What do you need help with today above six cards — Glucose and monitoring, Food and nutrition, Exercise and activity, Daily life and organisation, Safety and emergency, and Learning and education — each with a one-line description and a tool count." width="880">
</p>

The cards, each with a screen of the real interface:

<p align="center">
  <img src="docs/screenshots/projects.png" alt="The tool cards: SokeriPilot, SokeriExtension and SokeriSport, each with a screenshot of the real interface, a version chip, its tagline, the day its live site was last checked, its platform, the problems it answers and a short description." width="880">
</p>

The preview dialog — screenshot gallery, features, storage note, and links out:

<p align="center">
  <img src="docs/screenshots/modal.png" alt="The SokeriPilot preview dialog: a screenshot gallery with arrows and three dots on the left, description and feature list on the right, a keyboard hint, and Try it, How it works, GitHub and Full page links." width="880">
</p>

Mobile, 390 px wide (the navigation collapses to the brand and the theme switch):

<p align="center">
  <img src="docs/screenshots/mobile-hero.png" alt="The same hero on a phone: the brand and the theme switch, then the headline, the description and three full-width buttons: See every tool, Find your tool and a green Donate." width="320">
</p>

The images were captured from the production build with headless Chrome at 1440 px wide (the phone at
390 px, 2.5× density) and live in [`docs/screenshots`](docs/screenshots). The clip was recorded from the same
site with Playwright at 1280×800 and encoded with ffmpeg; click the still to play it.

## Tech stack

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | React 18.3 + TypeScript 5.6 | Components for the matcher, cards, modal and chart; types for the project data |
| Build | Vite 8.4 | Fast dev server, small production bundle, GitHub Pages friendly |
| Imagery | Three static WebP stills in the hero, a snap strip on phones | Real screenshots instead of a 3D scene: no extra chunk, nothing to draw per frame |
| Styling | One hand-written `src/index.css` (~2.4k lines) | Design tokens, light and dark themes, no CSS framework |
| Routing | One hub page, generated pages beside it | No client router: filters and the matcher keep state in the query string, and `scripts/build-pages.mjs` writes a plain-HTML page per tool |
| Fonts | Self-hosted WOFF2 (`src/fonts`) | No font CDN, so no third-party request and no IP transfer |
| Analytics | Our own counter: a Cloudflare Worker and D1 | Page views and clicks in one SQLite table, with a random visitor id in the first-party cookie `sokeri-visitor`. No IP address and no user agent string. The dashboard is built from the Worker's aggregates at deploy time and asks it for the last five minutes every 30 seconds (`/traffic`) |

Production bundle: ~215 kB of JavaScript (68 kB gzipped) and ~48 kB of CSS (10 kB gzipped). The
three.js hero was removed with the 2026 redesign, so there is no second chunk to download; the generated
pages add HTML only, and the nineteen link previews add 382 kB that a visitor never downloads — only the
service that unfurls a shared link asks for one.

## Project structure

```
.
├── .github/workflows/deploy.yml   # checks, then build + deploy to GitHub Pages
├── .github/workflows/checks.yml   # browser, weight, page and compliance checks
├── .github/workflows/versions.yml # daily version snapshot refresh, as a pull request
├── .github/workflows/live.yml     # weekly "does each tool address answer" record
├── docs/brand/                    # the mark, the lockups, the link-preview source, the LinkedIn copy
├── docs/screenshots/              # images used by this README
├── docs/media/                    # the tour clip and its poster frame
├── index.html                     # single entry point
├── public/
│   ├── icon.svg                   # favicon source: the sugar-ring mark
│   ├── favicon-32.png             # PNG favicon for browsers without SVG support
│   ├── apple-touch-icon.png       # 180 px iOS home-screen icon
│   ├── icon-192.png               # Android and legacy launcher icon, 192 px
│   ├── icon-512.png               # Android and legacy launcher icon, 512 px
│   ├── icon-maskable-512.png      # full-bleed icon for Android's mask
│   ├── manifest.webmanifest       # PWA manifest (relative URLs)
│   ├── privacy.html               # privacy notice: data, rights, transfers, retention
│   ├── disclaimer.html            # device status, dosing limits, liability, safety reports
│   ├── accessibility.html         # dated WCAG 2.2 AA conformance statement
│   ├── security.txt               # vulnerability disclosure contact (RFC 9116)
│   ├── robots.txt                 # points crawlers at the sitemap
│   ├── versions.json              # version snapshot, refreshed by the scheduled workflow
│   ├── live.json                  # last live check of the nineteen addresses
│   ├── share/                     # one 1200×630 link preview per tool
│   ├── sw.js                      # offline shell, scoped to its own base path
│   └── preview/                   # interface screenshots used by the site
├── src/
│   ├── App.tsx                    # page composition, reveal observer, hash links
│   ├── index.css                  # design system: tokens, layout, components, themes
│   ├── main.tsx                   # mount + service worker registration
│   ├── components/                # Nav, Hero, Mission, ToolFinder, Projects, MomentMap,
│   │                              # ProjectCard, ProjectModal, Latest, System, TIRChart,
│   │                              # DataMatrix, Approach, Closing, Footer
│   ├── data/
│   │   ├── projects.json          # single source of truth for the nineteen tools
│   │   ├── projects.ts            # typed view of it, with the deployed preview paths
│   │   ├── toolFinder.ts          # three questions, their weights and the ranking
│   │   └── contact.ts             # GitHub, LinkedIn, site, optional email
│   ├── fonts/                     # Inter Tight (variable) and Instrument Serif italic
│   └── lib/
│       ├── useTheme.ts            # light/dark, remembered in localStorage
│       ├── search.ts              # local typo-tolerant search
│       └── versions.ts            # one shared read of public/versions.json
├── scripts/                       # budgets, icons, screenshots, versions, generated pages
├── package.json
├── tsconfig.json
└── vite.config.ts                 # base '/SokeriLabs/' in production builds
```

## Getting started

Requires **Node 20.19+ or 22.12+** (Vite 8's floor; the deploy workflow uses Node 24).

```bash
npm install
npm run dev        # http://127.0.0.1:5173
```

| Script | Does |
| --- | --- |
| `npm run dev` | Vite dev server on `127.0.0.1:5173`, base `/` |
| `npm run build` | `node scripts/check-i18n.mjs`, `tsc --noEmit`, `vite build` into `dist/` (base `/SokeriLabs/`), then the per-tool pages in all six languages, sitemap and ItemList |
| `npm run versions` | Takes a full snapshot: reads every tool's `status.json` or `package.json` and rewrites `public/versions.json` (the one file the cards read) |
| `npm run versions:refresh` | Updates only the version and last-push date, keeps the old value when a repository cannot be read; the scheduled workflow runs it and opens a pull request |
| `npm run build:share` | Renders one 1200×630 link preview per tool into `public/share/` from `docs/brand/share-card.html` |
| `npm run build:og` | Renders `docs/brand/og-card.html` to `public/og.jpg` |
| `npm run build:icons` | Renders the PNG icons (32, 180, 192, 512, maskable 512) from the mark |
| `npm run check:i18n` | Proves every language's dictionary and tool data carry the same keys, lists and placeholders as English, that the finder's questions and options match the scoring table's count and order in all six languages, and that no component asks for a key that is missing |
| `npm run check:icons` | Proves every declared favicon, Apple touch icon and manifest icon exists at its size |
| `npm run check:status` | Compares the version snapshot with what each tool publishes, so a chip cannot go stale silently |
| `npm run check:data` | Validates `projects.json`, `categories.json` and `versions.json` against the fields, types and URLs the builders expect |
| `npm run check:live` | Asks each published tool address for an answer and writes `public/live.json` when an answer differs; the weekly workflow commits it |
| `npm run check:family` | Verifies every installable, offline, licence, storage and platform claim in `projects.json` against the manifest, service worker, licence file and README each tool publishes |
| `npm run check:pages` | Proves the nineteen generated pages, the tools index, the limits pages, the compare pages, the changelog, the sitemap, the ItemList, the share cards and the live-check rows exist and match the data |
| `npm run check:publish` | Reads every published file back from the live site and fails when one is missing, empty or a different size from the build; `deploy.yml` runs it after publishing and publishes again when it fails |
| `npm run traffic` | Asks our own counter for the last 28 days and rewrites `public/traffic.json`, which `/traffic` is rendered from: live visitors, returning visitors, pages, clicks, countries and the daily tables. While the counter is switched off, or when it does not answer, it leaves the last snapshot in place |
| `npm run check:compliance` | Fails when the published device status, dosing-output wording, legal disclosures or `security.txt` drift from the position the site states |
| `npm run check:format` | Validates the example `.sokeri.json` envelope and proves the validator rejects a broken file; the format is specified in `docs/format/sokeri-format.md`, and SokeriMap 1.1.2 is its first exporter and importer |
| `npm run check:report` | Runs the monthly report builder against a large fake counter answer, so its per-tool table and every advice line are checked while live traffic is still below the small-sample limit |
| `npm run check:promise` | Opens each published tool in Chromium and fails when its page requests anything from a host other than GitHub Pages; the weekly `No phone home` workflow runs it |
| `npm run check:budget` | Measures `dist/` against the size budgets in `scripts/check-budget.mjs` |
| `npm run check:vitals` | Loads the hub, the compare page and one tool page in Chromium and fails when first paint, largest paint or layout shift pass the budget in `scripts/check-vitals.mjs` (median of three loads) |
| `npm run check:screenshots` | Fails when the README images no longer match the build they came from |
| `npm run screenshots:accept` | Records the current images and build hash after a re-capture |
| `npm run check:links` | Checks every internal path and external URL the built site publishes |
| `npm run preview` | Serves the production build at `http://127.0.0.1:4173/SokeriLabs/` |
| `npm run e2e` | Playwright: service worker cache rules, axe accessibility, the day map, filters, the `?tool=` link, the offline notice, the language switch, generated-page layout at 1440 and 390 px, the printed tool sheet and the whole-card preview target, against the production build |

Because the production base is a sub-path, a local check of the real build is:

```bash
npm run build
npm run preview
# then open http://127.0.0.1:4173/SokeriLabs/
```

Opening `dist/index.html` from the filesystem will not work: the assets are absolute under `/SokeriLabs/`.

## Deployment

`.github/workflows/deploy.yml` runs on every push to `main` (and on manual dispatch). It calls
`.github/workflows/checks.yml` first, and starts the build only when every check passes. A failed
budget, page or accessibility check therefore stops the release:

1. Checks: the browser suite (service worker and axe accessibility), weight, generated pages,
   project data, compliance and README screenshots
2. `actions/checkout` and `actions/setup-node` (Node 24, npm cache)
3. `npm ci`
4. `npm run traffic`, which refreshes `public/traffic.json` from our own counter
5. `npm run build`
5. `actions/configure-pages`, `actions/upload-pages-artifact` (`dist/`), and a second copy of `dist/`
   as the `site` artifact
6. `actions/deploy-pages` into the `github-pages` environment
7. `npm run check:publish` against the live address: every file the build produced must answer with
   the same number of bytes. GitHub Pages has stored an intact artifact as 0-byte files before, so a
   mismatched publish is deployed again (up to three times), and the run fails if it is still broken.

A published page is not the end of a deploy: GitHub Pages lets a browser keep the HTML for ten minutes,
and every build renames the hashed bundle. A visitor who reloads inside that window gets the old HTML
and asks for a file the new deploy has removed, which is a blank page and no error. The hub therefore
reloads itself once with a fresh address when its bundle does not run (`index.html` holds the guard,
`src/main.tsx` clears the flag so a real outage cannot loop), and `e2e/boot.spec.mjs` keeps that path
working.

`.github/workflows/checks.yml` runs on every pull request, when the deploy workflow calls it, and on
manual dispatch:

1. **`npm run e2e`** — the service worker decides what a returning visitor is served offline, so its
   cache rules (`sw.js`) are checked in a real browser rather than by reading the file. The same run
   checks the hub, the legal pages, the tools index and every generated tool page with axe for the
   WCAG 2.2 A/AA failures that block someone (missing names, contrast, labels), and exercises the day map, the filter
   row and the whole-card preview target. `npm run check:vitals` uses the same Chromium to load
   the hub at 1440 and 390 px, the compare page and one tool page, and fails when first paint, largest
   paint or layout shift pass the budget in `scripts/check-vitals.mjs` (median of three loads).
2. **`npm run check:budget`** — the published weight is a budget in `scripts/check-budget.mjs`: total
   size, scripts and styles, the largest single asset and the preview images. A new dependency or an
   unoptimised screenshot fails the build instead of shipping.
3. **`npm run check:screenshots`** — the README screenshots are recorded in `docs/screenshots/source.json`
   with the hash of the build they came from. When the build moves on without them, the check fails.
   Re-capture the images, look at them, then run `npm run screenshots:accept`.
4. **`npm run check:pages`** — the per-tool pages, sitemap and ItemList are written after Vite finishes, so
   nothing else would notice one missing or linking a stylesheet hash that no longer exists.

`.github/workflows/links.yml` checks every link the site publishes — internal paths against `dist/`,
external URLs (including every tool's site and repository) against the network. It also runs every
Monday, so a renamed repository or a site that stops answering is noticed without a push; on that run it
also checks `public/versions.json` against each tool's published `status.json` or `package.json`, because a
stale version chip is otherwise silent. The same run calls `npm run check:family`, which verifies the claims `projects.json` makes about other repositories: every tool called installable must publish a manifest and a service worker, every tool called offline must answer `sw.js`, and every repository called MIT must have a `LICENSE` file. It also checks the platform and storage lines: "no install" cannot sit beside an installable tool, and a storage line that names localStorage, IndexedDB or memory must match what the tool's README says it keeps, including a README that only says it does *not* store there. A tool that drops its service worker fails the weekly run instead of keeping a chip that is no longer true. A missing back link, `og:image` or canonical URL is listed as a follow-up, because those live in the tool repositories. Every tool but Hypo Timer and SokeriPregnant publishes a version, so its card carries a chip and those two say "Version not published" instead. A mismatch fails that run, and
`npm run versions` rewrites the snapshot. The link checker lives
in `.github/actions/doc-links/`, a composite action the other Sokeri repositories can call:

```yaml
- uses: ErdalBirinci/SokeriLabs/.github/actions/doc-links@main
  with:
    dir: dist
    base: /SokeriSport/
```

`.github/workflows/versions.yml` (daily) and `.github/workflows/live.yml` (weekly) update
`public/versions.json` and `public/live.json`, and open a pull request when a version, a push date or an
answer changes. Both need **Settings → Actions → General → Workflow permissions → “Allow GitHub Actions
to create and approve pull requests”** to be on. When it is off, both runs fail at the pull-request step
with `GitHub Actions is not permitted to create or approve pull requests.` The `pull-requests: write`
permission in each workflow file is not enough on its own; the repository setting is a second gate. The
default workflow permission can stay read-only, and the setting is changed once by a repository admin.

The offline cache name is no longer a number edited by hand: `vite.config.ts` hashes the build output
and writes that hash into `dist/sw.js`, so a new build always invalidates the old cache.

`.github/dependabot.yml` opens grouped weekly pull requests for npm and GitHub Actions updates.

The repository's Pages source is set to **GitHub Actions**, so nothing is committed to a `gh-pages`
branch and `dist/` stays out of git.

**Renaming the repository or using a custom domain.** `vite.config.ts` sets
`base: mode === 'production' ? '/SokeriLabs/' : '/'`. For a different repository name, change that one
string. For a custom domain served from the root, set it to `'/'` and add a `public/CNAME` file.

## Editing the content

Almost all copy lives in data files rather than components:

- **`src/data/projects.json`** — for each tool: name, index, discipline, platform, tagline, description,
  three feature bullets, tags, accent colour, live/repo/try/docs links, where data is stored, what leaves
  the device, the moment it owns (`moment.hour` and a note), the filter groups it belongs to, the problem
  categories it answers (`categories`), the licence its repository publishes (`null` when none), and
  the preview screenshot files. `src/data/projects.ts` adds the deployed base path and the types; the build
  scripts read the JSON directly.
- **`src/data/categories.json`** — the six problem categories: their ids (the contract with
  `projects.json`), the labels shown on the cards, and a one-line blurb. Adding a category means adding an
  id here, to the union in `src/data/categories.ts`, and to the tools that answer it; the explorer, the
  filters and the tool pages all read the same file.
- **`src/data/toolFinder.ts`** — the three matcher questions, their options and the score each option
  adds to each tool. `scoreAnswers`, `rankMatches` and `bestMatch` turn selections into a recommendation
  and a runner-up.
- **`src/data/contact.ts`** — the contact e-mail, GitHub, LinkedIn and site links. The e-mail is the first
  button in the closing section; emptying the field hides that button again, and the privacy notice points
  at the same address.
- **`public/preview/*.webp`** — the screenshots shown inside the cards and the modal: 50 WebP files,
  one landing shot plus one or two product screens per tool, up to 1600 px wide. Portrait exports such
  as SokeriID's lock screen are recognised by their ratio and displayed uncropped.
- **`public/og.jpg`** — the 1200×630 link preview, rendered from `docs/brand/og-card.html`
  with `npm run build:og`.
- **`public/versions.json`** — the snapshot the cards read for their version chips. `npm run versions`
  takes a full snapshot; the daily workflow runs `npm run versions:refresh` and opens a pull request only
  when a version or a push date moved. The changelog reads the same file.
- **`public/share/*.jpg`** — one 1200×630 link preview per tool, named after the tool in lower case, rendered from
  `docs/brand/share-card.html` by `npm run build:share`. Re-run it when a tool name or a tagline changes;
  each tool page points its `og:image` at its own card.
- **`public/live.json`** — the last live check: the date and whether each tool address answered, written by
  `npm run check:live` in the weekly workflow. The tool pages and the changelog state it; nothing invents
  a status when the file is absent.
- **`public/icon.svg` and the PNG icons** — the mark, and the sizes iOS and Android ask for;
  `npm run build:icons` redraws the PNGs from the same geometry rather than from a separate file.

Section headings, eyebrows and the principles list are inline in their components
(`Mission.tsx`, `Approach.tsx`, `Closing.tsx`), because they are prose rather than structured data.

## Languages

The site is published in six languages: English (`/`), Turkish (`/tr/`), Spanish (`/es/`), German
(`/de/`), French (`/fr/`) and Portuguese (`/pt/`), and every one of them has the full set of pages,
including the four legal documents. English is the source: a string, tagline, description
or limits line is written there first, and every translation carries the same id in the same position.

- **`src/i18n/locales.json`** — the one list of languages: code, the name in its own language, the
  `html lang`, the `og:locale`, the date format, and whether that language publishes its own legal
  documents. The app, the page builder and every check read this file, so nothing counts to two.
- **`src/i18n/<code>.json`** — every interface string for that language: navigation, headlines,
  buttons, form labels, empty states, the preview dialog, the finder questions, the six paths and the
  footer. A value may hold a `{count}` placeholder, and a headline may be a list of lines.
  `src/i18n/i18n.ts` reads the dictionaries, `src/i18n/index.tsx` provides `useT`, `useProjects` and the
  other hooks, and `src/i18n/Rich.tsx` renders the `*italic*` emphasis.
- **`src/data/projects.<code>.json`**, **`categories.<code>.json`** and **`limits.<code>.json`** — the
  copy for the nineteen tools, the six problem categories and the limits box, with the same ids and the
  same order as the English files. Facts never move: ids, links, colours, licences and preview files
  stay English.
- **`public/<code>/`** — the privacy notice, disclaimer, accessibility statement and clinic one-pager
  in Turkish, Spanish, German, French and Portuguese, each carrying the same regulation, the same device
  position and the same dates as its English twin. Every one of the six languages publishes them, and
  the English text stays the binding one, which each translated page states.
- **`scripts/copy/<code>.mjs`** holds the text of the generated pages, one file per language;
  **`scripts/build-pages.mjs`** writes `/<code>/tools/<id>/`, `/<code>/tools/`,
  `/<code>/limits.html`, `/<code>/compare/`, `/<code>/changelog/` and the hub copy at `dist/<code>/index.html`.

A visitor downloads one language, not six. English rides in the entry bundle, because it is the source
and the fallback; the five other languages are separate chunks built from
**`src/i18n/bundles/<code>.ts`** and fetched by `src/i18n/load.ts` only when that language is read. The
hub copy at `dist/<code>/index.html` preloads its own chunk, so the words arrive with the entry bundle
instead of after it, and `index.html` paints a small mark until they do — the first frame is never an
empty box. `npm run check:budget` fails if the entry bundle grows past 300 KiB, which is what a
translation slipping back into it would do.

The language is part of the address on the hub and on every generated page, so a translated page can be
shared, bookmarked and indexed, and a reload keeps the language. In development, where the dev server
has no `/es/` directory, `?lang=es` does the same. The switch in the navigation is a list of languages
written in their own names; the generated pages use a `<details>` list, which needs no JavaScript.
Search folds the letters each language adds (`ş` finds `s`, `é` finds `e`) and reads a short list of
synonyms per language, so "azúcar" finds the glucose tools and "Zucker" finds the German ones.

`npm run check:i18n` fails when a key is missing in any language, when a list of lines has a different
length, when a placeholder exists on one side only, when a translated string is empty, or when a
component asks for a key the dictionary does not have. It also checks that the finder's question
options in every language match the count and order of the scoring table in `src/data/toolFinder.ts`,
so adding or reordering an option cannot shift a result silently. `npm run build` runs it first, so
no page can ship with a gap in one language.

## Design system

- **Tokens** in `:root` (`src/index.css`): warm paper `--bg` / `--surface`, ink `--ink`, `--muted`,
  hairlines `--line`, one deep green `--accent`, copper `--gold`, two shadow recipes `--shadow-sm` and
  `--shadow-lg`, `--ease`, `--shell` and `--nav-h`.
- **Type:** Inter Tight (variable, 400–700) for everything; Instrument Serif italic for the accented
  words in headings and the card taglines. Both are self-hosted with `font-display: swap`.
- **Themes:** light by default. The dark theme is applied with `data-theme="dark"` on `<html>` and the
  choice is stored in `localStorage` under `sokeri-theme`.
- **Motion:** one reveal observer for sections and a view-transition theme switch. Hover states are
  limited to a small lift and a slow image scale; everything is skipped when the visitor's system asks
  for reduced motion.
- **The day map:** six four-hour bands with a hairline ruler, one button per tool at its hour; on narrow
  screens it becomes a horizontal snap strip instead of six squeezed columns.
- **Problem explorer:** six cards, three columns down to two at 1120 px and one at 680 px, each with a
  label, a blurb and a count derived from the registry. The pressed state is carried by `aria-pressed`, a
  tick and a tinted surface, so it does not rely on colour alone, and it is hidden from the print index.
- **Browse controls:** filter pills, a search field, a comfortable/compact switch (remembered in
  `localStorage` under `sokeri-density`) and a print stylesheet that turns the grid into an A4 index.
- **Responsive breakpoints:** 1120 px (cards drop to two columns), 960 px (navigation collapses, hero
  stacks, the day map scrolls sideways), 680 px (single column, full-width buttons, the hero stills become
  a snap strip), with fluid `clamp()` type between them.

## Privacy and compliance

The site keeps its measurement small enough to explain on one page:

- No tag manager, no advertising, no social embeds, no tracking pixels, no third-party script, no profile.
- Page views and clicks are counted by the site's own counter: a Cloudflare Worker in `analytics/` that
  writes one row per event to a D1 database. The country comes from the connection at Cloudflare's edge
  and the address is dropped; the browser and the system are reduced to a short name before the row is
  written. Rows older than 90 days are deleted by a scheduled run.
- One first-party cookie, `sokeri-visitor`, holds a random number so a first visit can be told from a
  returning one. It is not used for advertising and is not shared; clearing site data removes it. A
  visitor who sends Do Not Track is not counted at all.
- The counter starts on but can be refused. The privacy notice carries one button that writes
  `sokeri-optout` for a year and deletes `sokeri-visitor`; `public/analytics.js` reads that cookie before
  it reads or writes anything, so a refused browser sends nothing. The same file is loaded with
  `data-counter="control"` on the privacy pages, so the button works while the counter has no address yet.
- The counter has two settings in `src/data/analytics.json`: `endpoint` and `enabled`. While the endpoint
  is empty nothing is loaded and nothing is sent, so a fork and a local build stay silent. The tracker is
  loaded by a guard in each page rather than by a plain tag, so a page that reloads itself into a new
  build is not counted twice; `e2e/analytics.spec.mjs` checks both rules.
- To deploy the counter, follow [`analytics/README.md`](analytics/README.md): one Worker, one database.
  The site keeps working without it and simply counts nothing. `npm run check:worker` proves the
  Worker, the schema and every endpoint against a local D1 in Cloudflare's runtime, before a deploy.
- Every other request stays on this origin. Fonts are self-hosted; images and styles come from the same
  domain. There is no font CDN and no external widget.
- The only stored value is `sokeri-theme` in `localStorage` (the light/dark choice), which is strictly
  functional and never leaves the browser.
- Hosting is GitHub Pages, which keeps technical request logs as the hosting provider; that, the legal
  basis, the EU/EEA transfer position, GDPR rights and the complaint route are written out in
  [`public/privacy.html`](public/privacy.html) (live at `/privacy.html`).
- No tool is presented as a certified medical device: the site states, per tool, that there is no CE
  mark under Regulation (EU) 2017/745, no UKCA mark and no FDA clearance, and that no clinical evaluation
  or post-market surveillance exists.
- Four tools return dosing-related output (SokeriSport, SokeriJet, SokeriShield, SokeriTune). That is
  regulated as a medical device in the EU (MDR Annex VIII rule 11), the UK and the US, so each of them
  carries a "Limits" box saying the output is an educational estimate, never a prescription, and the
  disclaimer spells out the consequence rather than claiming the tools are outside the category.
- `public/disclaimer.html` covers emergencies, paediatric use, the HIPAA position, the limits of the
  warranty clause (liability that cannot be excluded by law is not excluded), governing law and a
  safety-report route. `public/accessibility.html` is a dated conformance statement with the known
  failures. `public/security.txt` and `public/.well-known/security.txt` publish the disclosure contact.
- `npm run check:compliance` fails the build when any of that wording drifts, or when the old blanket
  "not a dosing calculator" claim comes back.
- The scheduled `live.yml` run records which tool addresses answered and when. A site that is down is
  shown as "No answer on <date>" rather than silently linked as if it were up; the build never waits for
  a third-party site.

<p align="center">
  <img src="docs/screenshots/privacy.png" alt="The privacy, legal and accessibility notice: a summary card stating that the site sets no cookies and counts visits with a cookieless counter, followed by a numbered section on who is responsible." width="720">
</p>

If you add a feature that touches personal data — a form, a newsletter, statistics — update
`public/privacy.html` first and bump the date at the top.

## Accessibility

Target: **WCAG 2.2 AA**, stated publicly with its known failures in
[`public/accessibility.html`](public/accessibility.html).

- Semantic landmarks (`header`, `nav`, `main`, `footer`), one `h1`, ordered headings, a skip link.
- Visible focus rings everywhere; the modal is labelled by the tool's heading, is keyboard operable with
  Escape and arrow keys, closes its zoom before the dialog, and returns focus to the card that opened it.
- The matcher allows a question to be skipped and writes its result into the URL, so a shared result does
  not require the recipient to answer again.
- The nineteen tool pages are plain HTML: they render without JavaScript, unlike the hub.
- A tool preview is a link (`?tool=<id>`), and an offline visit carries a status banner saying the cached
  copy may be older than the live site.
- Contrast measured at 17.9:1 for body text, 5.1:1 for secondary text and 7.8:1 for links on the page
  background in the light theme.
- `prefers-reduced-motion` disables the reveal animations and every transition.
- Interface stills carry alternative text on the cards; decorative previews are hidden from the
  accessibility tree because the card's name already describes them.
- The theme defaults to light and needs no stored value, so a fresh visit never depends on a previous
  choice.

Known gaps: the hub is a client-rendered React app, so it needs JavaScript to draw (the legal pages and
the nineteen tool pages are plain HTML and work without it, including the skip link). The legal pages use
the system font stack, the layered hero stills are decorative, and nothing has been tested with a real
screen reader yet — reports are welcome as issues.

## Browser support

Current evergreen browsers (Chrome, Edge, Firefox, Safari, and their mobile versions). The site uses
`color-mix()`, `clamp()`, CSS nesting-free custom properties, `<dialog>`, `IntersectionObserver` and
`ViewTransition` where available. The generated tool pages need none of it beyond the stylesheet.

## Licence

The hub is released under the [MIT licence](LICENSE): use it, fork it, translate it, change the copy
for your own projects, with the copyright notice kept in copies. Each tool page states the licence its
repository publishes: seventeen are MIT; SokeriPregnant states none, and Sokeri Kids publishes its code under MIT and its content under CC BY-NC 4.0. Translations
of the site or of any tool are explicitly welcome — see [`src/data/contact.ts`](src/data/contact.ts)
for the contact links.
