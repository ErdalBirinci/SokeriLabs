# The site's own counter

One Worker and one SQLite database, on Cloudflare's free plan. It receives a page
view or a click, stores one row, and answers the `/traffic` dashboard with
aggregates.

## What it stores

| Column | Where it comes from |
| --- | --- |
| `ts`, `day` | The time of the event, and its UTC day |
| `kind` | `view` or `click` |
| `path` | The page path, such as `/SokeriLabs/tools/sokerijet/` |
| `event`, `target` | For a click: the kind of link and where it went |
| `referrer` | Only the host that sent the visit |
| `country` | `request.cf.country` at the edge |
| `browser`, `os` | A short name, read from the user agent and then dropped |
| `lang`, `width` | The page language and the window width |
| `visitor` | A random number from the first-party cookie `sokeri-visitor` |
| `is_returning` | `1` when the cookie was already there (`returning` is a keyword in SQLite) |

It never stores an IP address and never stores a user agent string. Rows older
than 90 days are deleted by the scheduled run in `wrangler.toml`.

## Deploy, once

```bash
npm install -g wrangler      # or use npx
wrangler login

wrangler d1 create sokeri-analytics
# copy the database_id it prints into analytics/wrangler.toml

wrangler d1 execute sokeri-analytics --remote --file analytics/schema.sql
wrangler deploy --config analytics/wrangler.toml
```

The last command prints the Worker's address, for example
`https://sokeri-analytics.<your-subdomain>.workers.dev`.

## Turn it on

Edit `src/data/analytics.json`:

```json
{
  "provider": "Sokeri Labs counter",
  "endpoint": "https://sokeri-analytics.<your-subdomain>.workers.dev",
  "enabled": true,
  "retentionDays": 90
}
```

Then commit. The next deploy writes the tracker into every page and refreshes
`public/traffic.json`. The dashboard is at `/traffic/`; it is unlisted, asks
search engines to stay out, and is disallowed in `robots.txt`.

Before that, nothing is loaded and nothing is sent.

## Prove it here first

```bash
npm run check:worker
```

This starts the real `worker.js` in Miniflare — Cloudflare's own runtime, so the
same `workerd` and the same D1 SQLite — applies `schema.sql` to a database in a
temporary folder, and calls `/collect`, `/stats`, `/live` and the scheduled run.
It checks the numbers, the country from the edge, the short browser and system
names, the refusals (wrong origin, oversized body, broken JSON) and the 90-day
clean-up. Run it after any change to the SQL. The build of the site does not
depend on it, and no Cloudflare account is needed.

A deployed Worker answers the same way:

```bash
curl https://<worker>/live
curl "https://<worker>/stats?days=7"
```

Both answer JSON. `/collect` takes a POST, so a browser does that part.

## If the counter is lost

The site keeps working. `src/data/analytics.json` can point at a new Worker, and
the dashboard shows the last snapshot until a new one is written.
