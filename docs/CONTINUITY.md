# Continuity: what happens if I am not here

Fifteen tools for type 1 diabetes run without a server, a company or a subscription. That is good for
the people using them and bad for the project: there is exactly one maintainer. This file is the
recovery plan, written so that someone else — or a future me — can keep the tools working.

## What actually runs

| Thing | Where it lives | What breaks without it |
| --- | --- | --- |
| Hub and fifteen tool sites | GitHub Pages, deployed by Actions on push to `main` | Nothing immediately: Pages keeps serving the last artifact even if Actions stops |
| Source of every tool | Fifteen repositories under `github.com/ErdalBirinci` | Nobody can fix a bug or ship a change |
| Domain | No custom domain; `erdalbirinci.github.io` | Losing the GitHub account takes every URL with it |
| Contact address | `erdalbirinci@gmail.com`, in `src/data/contact.ts` and the legal pages | Privacy requests and safety reports have nowhere to go |

## Recovery, in order

1. **Get the code.** Every repository is public and MIT-licensed. A full local copy:
   `for r in SokeriLabs SokeriPilot ... ; do git clone https://github.com/ErdalBirinci/$r.git; done`
   Keep one offline copy (external drive, not only a cloud account).
2. **Rebuild one site.** Each repository's README names its install and build command; the hub is
   `npm ci && npm run build`, then `npm run preview` under `/SokeriLabs/`.
3. **Republish.** Either push to `main` (Actions deploys) or upload `dist/` to any static host and set
   the base path in `vite.config.ts`. The tools have no server dependency and no secrets to restore.
4. **Restore the domain.** If the account is lost, publish under a new host, then update the canonical
   URLs (`vite.config.ts` base, `index.html`, `sitemap.xml`) and the `SITE` constant in
   `scripts/build-pages.mjs`, so the legal pages and the hub do not point at a dead address.
5. **Keep the notices.** `public/privacy.html`, `public/disclaimer.html`, `public/accessibility.html` and
   `security.txt` are part of the product, not documentation. Do not publish a fork without them: the
   device-status wording is what keeps the tools honest.

## Accounts and ownership

GitHub (`ErdalBirinci`) is the only account that matters: it owns the code, Pages, Actions and the
issue tracker. There are no other credentials in the project, no API keys, no databases and no servers.
Anyone with repository admin can keep the sites alive.

## What a successor needs to know

- The regulatory position is deliberate. Do not "simplify" the disclaimers to "not a medical device":
  four tools return dosing-related output and the wording says so on purpose. `npm run check:compliance`
  fails when that wording drifts.
- `npm run check:family` compares the hub's claims with what each repository actually publishes. A
  claim that cannot be verified should be removed, not softened.
- The only measurement is GoatCounter, chosen for what it refuses to store: no cookie, no IP address,
  no user agent, no row that can be joined to another. Adding a second tracker, a form or an account
  would invalidate the privacy notice and the "no consent banner" position the tools are built on.
  `src/data/analytics.json` is the single place the counter is configured, and `/traffic` is the only
  page that shows the numbers; it stays out of the sitemap, out of robots and out of every link.

## Drill

Once a year: clone every repository into a fresh directory, build the hub from scratch, and run
`npm run check:compliance` and `npm run check:family`. If any step needs knowledge that is only in
someone's head, write it here.
