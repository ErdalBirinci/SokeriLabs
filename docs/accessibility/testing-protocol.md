# Assistive-technology testing protocol

The accessibility statement says "partially conforms", and the reason is honest: no page has been
tested with a real screen reader. Automated rules find roughly a third of real barriers. This is the
script for the session that closes the gap.

## Who

Three sessions, one per platform. Ideally the participant uses a screen reader daily; for type 1
diabetes that is not an edge case — diabetic retinopathy is common, and the tools are used at 3 a.m.
with one hand.

| Session | Screen reader | Browser and device | Time |
| --- | --- | --- | --- |
| A | NVDA (latest) | Firefox and Chrome, Windows | 60 min |
| B | VoiceOver | Safari, macOS and iOS | 60 min |
| C | TalkBack | Chrome, Android | 45 min |

## What to ask the participant to do

1. Land on the hub and say out loud what the page is for, without help.
2. Find a tool for "a sick day at 3 a.m." using only the matcher.
3. Open a tool's preview dialog, move between screenshots, close it, and confirm where focus went.
4. Filter the grid to offline tools, then clear the filter.
5. Read the "Limits" box on any tool page and say what it forbids.
6. Reach the privacy notice and the disclaimer from the footer.
7. On the disclaimer, find the emergency paragraph.
8. Change the theme and confirm nothing became unreadable.
9. Zoom to 200% and repeat steps 2 and 5.
10. With reduced motion enabled, confirm nothing is hidden or unreadable.

## Recording

For each step note: completed unaided / completed with help / blocked, the announcement heard, the
severity (blocker, serious, minor) and the page URL. A blocker is anything that stops a task; a serious
issue makes it possible only with sighted help.

## After the session

- File each finding as an issue with the step number and the announcement text.
- Fix blockers before anything else; the statement's "known failures" section changes only when the
  evidence changes.
- Re-run `npm run e2e` afterwards, then update `public/accessibility.html` only if the session actually
  changed what can be claimed.

## Privacy

Sessions are voluntary, recorded only with consent, and no health data is collected. Do not ask the
participant about their condition; the task list is about the interface, not their diabetes.
