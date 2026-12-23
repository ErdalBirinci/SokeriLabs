# SokeriLabs — Brand Film (120 seconds)

A two-minute English brand film for SokeriLabs: **“Technology with a Purpose. Built for Life.”**

The film opens on the everyday reality of type 1 diabetes, introduces the open-source SokeriLabs ecosystem, shows real interfaces from the tools, explains the privacy-first architecture and the move to a single MIT licence, then closes on Espoo, Finland and the brand promise.

## Files

- `SokeriLabs-Brand-Film-120s.mp4` — finished film with American English voiceover, original score and sound design (no burnt-in captions; use the `.srt` file)
- `SokeriLabs-Brand-Film-120s.srt` — sidecar English subtitles (26 cues)
- `SokeriLabs-Brand-Film-120s-poster.jpg` — cover frame
- `SokeriLabs-Brand-Film-120s-LICENSES.md` — music, voice, font, brand and imagery licensing and attribution
- `BRAND-FILM.md` — this production and accuracy record

The film and its subtitles are also copied into the site build at `video/` and linked from the Contact section of the live site (`Watch the film`, `Download MP4`, `Subtitles (.srt)`, `Production notes`). These files in `docs/video/` stay the single source.

## Technical specifications

| Item | Delivered value |
| --- | --- |
| Duration | 120.000 s (exactly 2:00; 2,880 frames at 24 fps) |
| Picture | 1920 × 1080, 16:9, 24 fps, progressive |
| Video codec | H.264 High, yuv420p, BT.709, CRF 18 |
| Audio codec | AAC-LC, 48 kHz, stereo, 256 kbps |
| Loudness | −14.0 LUFS integrated, −1.3 dBTP, LRA 4.1 LU |
| Subtitles | Separate English `.srt` sidecar; no captions are burnt into the picture |
| Fade | Starts and ends on black |

**Resolution note.** The film was rendered natively at 1920 × 1080 (Full HD, 16:9). 4K UHD (3840 × 2160) was not rendered; this is the highest practical resolution of the local pipeline, used under the brief's fallback clause. All type, gradients, motion graphics and screenshots were composed at 1920 × 1080.

## Scene guide and narration

The voiceover follows the supplied script. Scene boundaries are exact; narration start times refer to the final mix (the full transcript and timings are also in the `.srt`).

| Time | Scene | On-screen text | Visuals |
| --- | --- | --- | --- |
| 00:00–00:15 | 1 · The Reality | “LIVING WITH TYPE 1 DIABETES IS A DAILY CHALLENGE.” | Black open, heartbeat-like pulse and low pulse line, illustrative glucose-sensor close-up, a phone showing a real crop of the SokeriExtension toolbar reading |
| 00:15–00:30 | 2 · The Purpose | “TECHNOLOGY WITH A PURPOSE.” | Fragmented data streams connect into a 19-node constellation; official SokeriLabs lockup reveals at 00:25.6 |
| 00:30–00:45 | 3 · Introducing SokeriLabs | “SOKERILABS” · “OPEN SOURCE. PRIVACY FIRST. BUILT FOR REAL LIFE.” | Real live website in a browser window: home page, then the real problem explorer and project cards (captured from the deployed site) |
| 00:45–01:20 | 4 · The Ecosystem | “MONITOR.” → “UNDERSTAND.” → “PLAN.” → “LEARN.” → “LIVE BETTER.” | Real interfaces: SokeriPilot, SokeriExtension, SokeriReport, SokeriPlate, SokeriSport, SokeriMenu, SokeriQuest, Sokeri Kids; closing orbit with all 19 tools and the line “Individually practical. Together, an ecosystem.” |
| 01:20–01:40 | 5 · Privacy and Open Source | “YOUR DATA. YOUR CONTROL.” · “OPEN SOURCE. ACCESSIBLE TECHNOLOGY.” | Real site data ledger from the live site; repo `LICENSE` text, `scripts/check-family.mjs` excerpt and the list of 19 public repositories, each marked MIT |
| 01:40–01:52 | 6 · The Mission | “BUILT IN ESPOO, FINLAND.” · “BUILT WITH PURPOSE.” | Midnight-blue Nordic horizon, aurora light trails, 19 nodes moving into a ring; Espoo coordinates 60.2055° N, 24.6559° E |
| 01:52–02:00 | 7 · The Final Reveal | “SOKERILABS” · “TECHNOLOGY WITH A PURPOSE. BUILT FOR LIFE.” · `https://erdalbirinci.github.io/SokeriLabs/` | Official lockup illuminated in midnight blue with a slow sheen and glow, then fade to black |

### Narration timeline

| Start | Voiceover |
| --- | --- |
| 00:01.70 | Every day, millions of people live with Type 1 diabetes. |
| 00:06.18 | Every decision matters. |
| 00:08.04 | Every reading tells a story. |
| 00:10.49 | And behind every number is a life that deserves to be easier. |
| 00:15.95 | But what if technology could make some of those everyday challenges simpler? |
| 00:20.86 | What if useful tools were accessible to everyone, without unnecessary complexity? |
| 00:30.90 | Introducing SokeriLabs. |
| 00:33.51 | An independent, open-source collection of digital tools and applications designed to support everyday life with Type 1 diabetes. |
| 00:45.90 | From glucose insights and sports support to nutrition tracking, reporting, browser integrations and interactive learning, every project addresses a different everyday challenge. |
| 00:57.62 | Individually, they are practical tools. |
| 01:01.23 | Together, they represent a growing ecosystem built around one simple idea: making life with Type 1 diabetes a little easier. |
| 01:20.80 | Because personal health data deserves respect. |
| 01:24.24 | SokeriLabs embraces open-source development, privacy-conscious design and accessible technology. |
| 01:30.81 | No unnecessary complexity. |
| 01:33.44 | No unnecessary barriers. |
| 01:35.74 | Just practical tools built with a clear purpose. |
| 01:40.85 | Built in Espoo, Finland, |
| 01:43.22 | SokeriLabs is more than a collection of applications. |
| 01:47.20 | It's a personal commitment to turning technology into something meaningful. |
| 01:52.80 | SokeriLabs. |
| 01:54.44 | Technology with a purpose. |
| 01:56.84 | Built for life. |

**Pronunciation note.** The synthetic narrator reads “Sokeri Labs” as two words, the natural spoken form of the brand and the form in the official lockup. The subtitles use the brief's spelling “SokeriLabs”. No words were added, removed or reordered.

## Featured applications

All names and features come from `src/data/projects.json`, the generated tool pages and the live tool sites. Every project shown exists and is publicly linked from the hub.

| Tool | Real interface shown | On-screen feature lines |
| --- | --- | --- |
| SokeriPilot | `pilot-live.webp` | Android Auto cockpit; value, trend and reading age; low-soon and high-soon alerts |
| SokeriExtension | `extension-live.webp` | Libre and Dexcom in the toolbar; charts from 3 hours to 7 days; reports generated locally |
| SokeriReport | `report-live.webp` | 14-day to 3-month summary; one printable page; zero bytes uploaded |
| SokeriPlate | `plate-live.webp` | Meal, bolus and follow-up log; delayed-rise patterns; local-first journal |
| SokeriSport | `sport-live.webp` | Pre-workout carbohydrate plan; three-hour projection; deterministic rule engine |
| SokeriMenu | `menu-live.webp` | Local menu OCR; carbohydrate ranges with confidence; on-device comparison |
| SokeriQuest | `quest-live.webp` | 18 scenarios; replay any decision; clinical metrics and debrief |
| Sokeri Kids | `kids-live.webp` | Printable colouring and puzzles; two picture stories; works offline |
| All 19 tools | One real preview thumbnail for each tool in the 00:45–01:20 orbit | — |

## Accuracy, claims and medical position

- **No fabricated interfaces.** Every product screen is a real preview asset from `public/preview/` or a live-site capture of the deployed hub. The code and licence panels show the repository's own `LICENSE` and `scripts/check-family.mjs` text. The only abstract visuals are the cinematic backgrounds and motion graphics (data streams, pulse line, constellation, light trails).
- **No fictional product features or statistics.** “18 scenarios”, the report periods, “three-hour projection”, “14-day to 3-month” and “19 tools” are taken from the project data. There are no invented user counts, clinical outcomes, testimonials or performance claims.
- **Not a medical device.** The film does not call SokeriLabs a medical platform, an AI system or a replacement for clinicians. Each tool remains a personal, educational aid; the hub's device position (no CE mark, UKCA mark or FDA clearance) is unchanged. The real website screenshots retain the site's own footer and fine print.
- **Privacy wording.** “No accounts. No servers behind the tools. Nothing uploaded to this site.” and the counters “00 accounts / 00 own servers / MIT licence” match the site copy. The data-ledger panel is the site's real “Where the data lives” table, including the entries where a user-chosen feed may leave the device (Nightscout, sensor provider, paired browser). “Runs on your device” is the site's own privacy position; optional feeds are named in that ledger.
- **Licences.** All nineteen tools were made MIT-licensed before this film, each repository carries a `LICENSE` file, and the film's Scene 5 states the single MIT licence on screen (`19 tools · one licence · plain web technology`). The website attribution line “© 2026 Erdal Birinci” is visible in the `LICENSE` panel.
- **Brand.** The mark and lockup geometry are the official files in `docs/brand/`; the dark-background colours (`#F7F6F2` ring/wordmark, `#3FD9BD` dot and accent) follow the official dark icon in `public/icon.svg`. The logo is not redrawn or distorted.
- **Espoo coordinates.** 60.2055° N, 24.6559° E are the coordinates of Espoo, Finland.
- **Illustrative background.** The Scene 1 sensor disc is a generic AI-generated illustration, not a named CGM product; it carries no brand, reading or medical claim. The phone beside it shows a real crop of SokeriExtension's interface. No identifiable people or dogs appear; the only character is the official cartoon artwork inside the real Sokeri Kids screenshot.

## Quality control record

| Check | Result |
| --- | --- |
| Duration exactly 120.000 s | Pass — `ffprobe` reports 120.000000 s, 2,880 frames at 24 fps |
| 16:9 picture | Pass — 1920 × 1080 |
| American English male voice | Pass by model — Piper `en_US-john-medium`, a single US male voice trained on public-domain LibriVox recordings; synthetic, no human recording sampled (subjective listening not possible in this environment) |
| Voiceover and visuals synchronised | Pass — every narration segment is placed within its scene and measured against its cue; SRT matches |
| Music licence for commercial use and redistribution | Pass — original score written for this film; no third-party samples or master recording (see `SokeriLabs-Brand-Film-120s-LICENSES.md`) |
| Official branding | Pass — official SVG mark and lockup; dark-theme colours from `public/icon.svg` |
| Real applications only | Pass — all 19 names and every screenshot exist in the repository or live site |
| No fabricated product features | Pass — feature lines checked against `src/data/projects.json` |
| Coherent 7-scene narrative | Pass — reality → purpose → introduction → ecosystem → privacy/open source → mission → reveal |
| Final URL correct and readable | Pass — `https://erdalbirinci.github.io/SokeriLabs/` |
| Separate SRT | Pass — 26 cues, valid and monotonic; the picture carries no burnt-in captions and no chapter counter |
| Loudness and peak | Pass — −14.0 LUFS integrated, −1.3 dBTP, no clipping |
| Fade in / fade out | Pass — first frames black, last frames black |

**Listening limitation.** The voiceover and score were checked numerically (duration, alignment, spectral peaks, loudness) and visually; the audio was not monitored on speakers in this headless environment.
