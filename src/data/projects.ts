export type Preview = { src: string; caption: string }

// Public assets live under the deployed base path (/SokeriLabs/ on GitHub Pages).
const previewShot = (file: string) => `${import.meta.env.BASE_URL}preview/${file}`

export type Project = {
  id: string
  index: string
  name: string
  discipline: string
  platform: string
  tagline: string
  description: string
  features: string[]
  tags: string[]
  accent: string
  accentSoft: string
  live: string
  repo: string
  tryLink: string
  docsLink: string
  storage: string
  leavesDevice: string
  // Only the projects that publish a status.json get a version chip. The card
  // reads it from the tool's own site, so a missing file simply means no chip.
  statusJson: boolean
  preview: Preview[]
}

export const projects: Project[] = [
  {
    id: 'sokeripilot',
    index: '01',
    name: 'SokeriPilot',
    discipline: 'Drive',
    platform: 'Android 8.0+ · Android Auto',
    tagline: 'Your glucose in sight, your eyes on the road.',
    description:
      'An Android Auto cockpit that reads the CGM app you already use — through its notification, an xDrip+ broadcast or your own Nightscout server — and puts one large, legible value beside navigation. No dosing advice, no account, and nothing uploaded unless you configure it.',
    features: [
      'Value, trend arrow, band and reading age, sized for behind the wheel',
      '“Low soon” and “High soon” from a 15-minute slope, at most once per half hour',
      'Starts when the car screen opens, stops when you unplug; urgent lows repeat until acknowledged',
    ],
    tags: ['Kotlin', 'CGM', 'Car App Library'],
    accent: '#0B7F6B',
    accentSoft: 'rgba(11, 127, 107, 0.12)',
    live: 'https://erdalbirinci.github.io/SokeriPilot/',
    repo: 'https://github.com/ErdalBirinci/SokeriPilot',
    tryLink: 'https://erdalbirinci.github.io/SokeriPilot/',
    docsLink: 'https://github.com/ErdalBirinci/SokeriPilot#readme',
    storage: 'Android storage on your phone',
    leavesDevice: 'Only if you add Nightscout',
    statusJson: true,
    preview: [
      { src: previewShot('pilot-live.webp'), caption: 'The cockpit, beside the map' },
      { src: previewShot('pilot-1.webp'), caption: 'Choosing the CGM source' },
      { src: previewShot('pilot-2.webp'), caption: 'Target range settings' },
    ],
  },
  {
    id: 'sokeriextension',
    index: '02',
    name: 'SokeriExtension',
    discipline: 'Glance',
    platform: 'Chrome MV3 · Libre & Dexcom',
    tagline: 'Your sensor reading, in the browser toolbar.',
    description:
      'Two Manifest V3 extensions that bring FreeStyle Libre or Dexcom readings into the toolbar: live value, trend arrow, 3/6/12/24-hour charts, time in range and thresholds you can snooze. Your session stays in your own browser and talks only to your sensor provider’s servers.',
    features: [
      'Toolbar badge, five trend arrows and charts from three hours to seven days',
      'Snoozable alerts with repeat, night escalation and a signal-loss watch',
      'A one-page PDF report and full-tab clinic mode, generated locally',
    ],
    tags: ['Manifest V3', 'LibreView', 'Dexcom Share'],
    accent: '#1F5BB8',
    accentSoft: 'rgba(31, 91, 184, 0.12)',
    live: 'https://erdalbirinci.github.io/SokeriExtension/',
    repo: 'https://github.com/ErdalBirinci/SokeriExtension',
    tryLink: 'https://erdalbirinci.github.io/SokeriExtension/',
    docsLink: 'https://github.com/ErdalBirinci/SokeriExtension#readme',
    storage: 'chrome.storage in your browser',
    leavesDevice: 'Only your sensor provider',
    statusJson: true,
    preview: [{ src: previewShot('extension-live.webp'), caption: 'Toolbar reading and chart' }],
  },
  {
    id: 'sokerisport',
    index: '03',
    name: 'SokeriSport',
    discipline: 'Train',
    platform: 'Installable PWA · works offline',
    tagline: 'Plan the blood sugar side before you put your shoes on.',
    description:
      'A pre-exercise readiness simulator. Glucose, trend arrow, active insulin, sport and intensity go through one deterministic rule engine and come back as a plan: pre-workout carbohydrate, in-session fuelling, a temporary basal and a three-hour projection.',
    features: [
      'Same input, same plan — no randomness and no hidden coefficients',
      'Active insulin converted into a projected drop with the sport’s sensitivity multiplier',
      'Plan-versus-outcome logging, plus a “what would change this?” replay',
    ],
    tags: ['Vanilla JS', 'No dependencies', 'Sport profiles'],
    accent: '#9A610F',
    accentSoft: 'rgba(154, 97, 15, 0.13)',
    live: 'https://erdalbirinci.github.io/SokeriSport/',
    repo: 'https://github.com/ErdalBirinci/SokeriSport',
    tryLink: 'https://erdalbirinci.github.io/SokeriSport/app.html',
    docsLink: 'https://erdalbirinci.github.io/SokeriSport/science.html',
    storage: 'localStorage on your device',
    leavesDevice: 'No',
    statusJson: true,
    preview: [
      { src: previewShot('sport-live.webp'), caption: 'The simulator, with its 3-hour projection' },
      { src: previewShot('sport-2.webp'), caption: 'The plan' },
    ],
  },
  {
    id: 'sokeriplate',
    index: '04',
    name: 'SokeriPlate',
    discipline: 'Eat',
    platform: 'React · IndexedDB · PWA',
    tagline: 'Remember the fourth hour of your meal.',
    description:
      'A local-first journal built around the delayed rise. Log a meal, its bolus and then the 2- and 4-hour result, and repeated pairs become a personal pattern — because a high-fat dinner can look perfect at two hours and climb at three.',
    features: [
      'Delayed-rise tendency from your own paired labels, with the sample size attached',
      'Follow-up checks derived from the logs, plus an .ics file for closed tabs',
      'A printable clinical summary and CGM label import with a review step',
    ],
    tags: ['IndexedDB', 'Meal memory', 'Clinical summary'],
    accent: '#A83650',
    accentSoft: 'rgba(168, 54, 80, 0.12)',
    live: 'https://erdalbirinci.github.io/SokeriPlate/',
    repo: 'https://github.com/ErdalBirinci/SokeriPlate',
    tryLink: 'https://erdalbirinci.github.io/SokeriPlate/app/',
    docsLink: 'https://erdalbirinci.github.io/SokeriPlate/',
    storage: 'IndexedDB on your device',
    leavesDevice: 'No',
    statusJson: true,
    preview: [
      { src: previewShot('plate-live.webp'), caption: 'The journal and weekly review' },
      { src: previewShot('plate-2.webp'), caption: 'History' },
    ],
  },
  {
    id: 'sokerireport',
    index: '05',
    name: 'SokeriReport',
    discipline: 'Summarise',
    platform: 'Runs in the browser · no install',
    tagline: 'A glycemic summary before your appointment.',
    description:
      'Drop in a LibreView, Dexcom Clarity or Nightscout export — CSV, JSON, or a PDF with a readings table — and get a one-page A4 report in about ten seconds: time in range, variability, GMI, the dawn phenomenon and your most frequent low hours.',
    features: [
      'Reads exports as they come from LibreView, Clarity and Nightscout',
      '14-day, 1-month and 3-month summaries on a single printable page',
      'Zero bytes uploaded, with an encrypted archive you save yourself',
    ],
    tags: ['AGP', 'TIR & GMI', 'Zero-cloud'],
    accent: '#5646BE',
    accentSoft: 'rgba(86, 70, 190, 0.13)',
    live: 'https://erdalbirinci.github.io/SokeriReport/',
    repo: 'https://github.com/ErdalBirinci/SokeriReport',
    tryLink: 'https://erdalbirinci.github.io/SokeriReport/',
    docsLink: 'https://github.com/ErdalBirinci/SokeriReport#readme',
    storage: 'Memory, cleared with the tab',
    leavesDevice: 'No',
    statusJson: true,
    preview: [{ src: previewShot('report-live.webp'), caption: 'The one-page report' }],
  },
  {
    id: 'sokeriquest',
    index: '06',
    name: 'SokeriQuest',
    discipline: 'Learn',
    platform: 'Plain HTML/CSS/JS · offline',
    tagline: 'Practice the day before it happens.',
    description:
      'A browser simulation of a full day with type 1 diabetes. Seventeen scenarios — a late dinner, a fever, a night shift, a pump failure — each with its own trap, scored with clinical metrics and a debrief that names the decision behind every low.',
    features: [
      'Insulin action curves, delayed gastric emptying and counter-regulation in one model',
      'Deterministic days: replay any decision and see the counterfactual line',
      'Classroom mode, a carb-counting drill and a page on the model’s limits',
    ],
    tags: ['Simulation', 'Education', 'No dependencies'],
    accent: '#237A45',
    accentSoft: 'rgba(35, 122, 69, 0.12)',
    live: 'https://erdalbirinci.github.io/SokeriQuest/',
    repo: 'https://github.com/ErdalBirinci/SokeriQuest',
    tryLink: 'https://erdalbirinci.github.io/SokeriQuest/game.html',
    docsLink: 'https://erdalbirinci.github.io/SokeriQuest/accuracy.html',
    storage: 'localStorage on your device',
    leavesDevice: 'No',
    statusJson: true,
    preview: [
      { src: previewShot('quest-live.webp'), caption: 'Choose a day' },
      { src: previewShot('quest-1.webp'), caption: 'A simulated day' },
    ],
  },
  {
    id: 'sokeriid',
    index: '07',
    name: 'SokeriID',
    discipline: 'Rescue',
    platform: 'React · Canvas · Web NFC',
    tagline: 'Your lock screen should speak for you.',
    description:
      'A studio that turns the wallpaper you already have into a medical notice a stranger can read: the insulin you take, the insulin nobody should give you while you are unconscious, and the people who can answer for you. The same record is written to an ordinary NFC tag that needs no battery, app or network.',
    features: [
      'Lock screen at your phone’s exact pixels, a wallet card and an A4 sheet of eight',
      'NFC payload fitted to NTAG213, 215 or 216 by priority, never cut mid-sentence',
      'Contrast measured on the pixels it actually painted, with a QR fallback for iPhones',
    ],
    tags: ['Canvas', 'NFC tag', 'Offline'],
    accent: '#B3261E',
    accentSoft: 'rgba(179, 38, 30, 0.12)',
    live: 'https://erdalbirinci.github.io/SokeriID/',
    repo: 'https://github.com/ErdalBirinci/SokeriID',
    // /studio and /legal are client routes served through 404.html, so GitHub Pages
    // answers them with a 404 status even though the app renders. Linking the root
    // keeps the published-link check honest.
    tryLink: 'https://erdalbirinci.github.io/SokeriID/',
    docsLink: 'https://github.com/ErdalBirinci/SokeriID#readme',
    storage: 'localStorage on your device',
    leavesDevice: 'No',
    statusJson: true,
    preview: [
      { src: previewShot('id-live.webp'), caption: 'The studio, beside the lock screen it exports' },
      { src: previewShot('id-1.webp'), caption: 'The generated lock screen' },
      { src: previewShot('id-2.webp'), caption: 'The exports and the NFC tag writer' },
    ],
  },
  {
    id: 'sokerijet',
    index: '08',
    name: 'SokeriJet',
    discipline: 'Travel',
    platform: 'Browser · installable, offline',
    tagline: 'Your basal dose doesn’t know you flew.',
    description:
      'A deterministic planner for once-daily basal insulin across time zones. Two cities, a flight and your usual injection hour become an hour-by-hour ladder — the days before departure, every hour in the air, the mornings after landing — plus the sensors, needles and hypo supplies the trip actually needs.',
    features: [
      'Real IANA offsets at the moment of the flight, daylight saving and 45-minute zones included',
      'Overlap and gap bands show the hour that carries two doses or the thinnest coverage',
      'Print, .ics export or a shareable URL, calculated entirely in the page',
    ],
    tags: ['Clock arithmetic', 'Time zones', 'Offline'],
    accent: '#0C4F48',
    accentSoft: 'rgba(12, 79, 72, 0.12)',
    live: 'https://erdalbirinci.github.io/SokeriJet/',
    repo: 'https://github.com/ErdalBirinci/SokeriJet',
    tryLink: 'https://erdalbirinci.github.io/SokeriJet/planner.html',
    docsLink: 'https://github.com/ErdalBirinci/SokeriJet#how-the-ladder-is-calculated',
    storage: 'localStorage in your browser',
    leavesDevice: 'No',
    statusJson: false,
    preview: [
      { src: previewShot('jet-live.webp'), caption: 'The landing page, on a sample route' },
      { src: previewShot('jet-1.webp'), caption: 'The planner: route, flight and basal settings' },
      { src: previewShot('jet-2.webp'), caption: 'The dose ladder, home clock and destination clock' },
    ],
  },
  {
    id: 'sokerishield',
    index: '09',
    name: 'SokeriShield',
    discipline: 'Sick days',
    platform: 'Web app · offline · not clinically reviewed',
    tagline: 'A structured second check for a sick day.',
    description:
      'A caregiver’s sick-day companion for paediatric type 1. Glucose, blood or urine ketones, regimen and weight run through a published rule table and come back as one disposition — give, wait or none — with fluids, a recheck time and escalation advice. Every number it shows is traceable, and the app says plainly that it is not clinically reviewed yet.',
    features: [
      'Three short steps — plan, readings, symptoms — with a read-back before anything is sized',
      'One disposition shared by the card, the copy summary, the print view and history',
      'A school handover sheet, a reduced 3 a.m. view and a local given/not-given record',
    ],
    tags: ['Rule engine', 'Sick-day care', 'Offline'],
    accent: '#0B6B58',
    accentSoft: 'rgba(11, 107, 88, 0.12)',
    live: 'https://erdalbirinci.github.io/SokeriShield/',
    repo: 'https://github.com/ErdalBirinci/SokeriShield',
    tryLink: 'https://erdalbirinci.github.io/SokeriShield/',
    docsLink: 'https://github.com/ErdalBirinci/SokeriShield#what-it-does',
    storage: 'localStorage on your device',
    leavesDevice: 'No',
    statusJson: false,
    preview: [
      { src: previewShot('shield-live.webp'), caption: 'A sick-day check, in three steps' },
      { src: previewShot('shield-1.webp'), caption: 'The result card: dose, fluids and recheck time' },
      { src: previewShot('shield-2.webp'), caption: 'Step 2: glucose, ketones and the values behind the dose' },
    ],
  },
  {
    id: 'sokeritune',
    index: '10',
    name: 'SokeriTune',
    discipline: 'Tune',
    platform: 'React · pharmacokinetic model',
    tagline: 'Test tomorrow’s settings on last month’s days.',
    description:
      'Replays 14–30 days of CGM history through an insulin model, so moving the ISF, ICR or basal slider shows how those same days would have looked. The recorded trace and the scenario trace sit on one chart, with time in range, hypo episodes and every headline metric measured against what actually happened.',
    features: [
      'Nightscout JSON and CSV, Clarity, LibreView and generic imports, parsed locally',
      'A capped autotune: ratios move at most ±20%, basal ±15%, scored against hypos',
      'The unexplained residual is added back, so only the insulin decision changes',
    ],
    tags: ['Counterfactual', 'CGM replay', 'Autotune'],
    accent: '#0E6B57',
    accentSoft: 'rgba(14, 107, 87, 0.12)',
    live: 'https://erdalbirinci.github.io/SokeriTune/',
    repo: 'https://github.com/ErdalBirinci/SokeriTune',
    tryLink: 'https://erdalbirinci.github.io/SokeriTune/',
    docsLink: 'https://github.com/ErdalBirinci/SokeriTune#how-the-simulation-works',
    storage: 'Memory, with settings in localStorage',
    leavesDevice: 'No',
    statusJson: false,
    preview: [
      { src: previewShot('tune-live.webp'), caption: 'The landing page, with a live demo chart' },
      { src: previewShot('tune-1.webp'), caption: 'The simulator: recorded day, scenario trace, five metrics' },
      { src: previewShot('tune-2.webp'), caption: 'An autotune proposal applied to the same day' },
    ],
  },
  {
    id: 'sokerible',
    index: '11',
    name: 'SokeriBLE',
    discipline: 'Collect',
    platform: 'Web Bluetooth · GATT 0x1808',
    tagline: 'The meter already speaks an open standard.',
    description:
      'A browser reader for the Bluetooth Glucose Profile. It walks the glucose service, pulls the stored history out of an ordinary fingerstick meter, decodes every context field and sensor-status bit, and exports the session as CSV or JSON. No vendor app, no account, and the readings are gone when the tab closes.',
    features: [
      'RACP stored-record sync, then live notifications as new stick readings arrive',
      'Complete GLS 1.0.1 decoding, including SFLOAT edge cases and 12 status bits',
      'A raw GATT frame behind each row, plus a demo that runs the real parsers',
    ],
    tags: ['Web Bluetooth', 'GLS 1.0.1', 'CSV & JSON'],
    accent: '#0F5F4E',
    accentSoft: 'rgba(15, 95, 78, 0.12)',
    live: 'https://erdalbirinci.github.io/SokeriBLE/',
    repo: 'https://github.com/ErdalBirinci/SokeriBLE',
    tryLink: 'https://erdalbirinci.github.io/SokeriBLE/',
    docsLink: 'https://github.com/ErdalBirinci/SokeriBLE#the-glucose-service-byte-by-byte',
    storage: 'Memory, exported as CSV or JSON',
    leavesDevice: 'No',
    statusJson: false,
    preview: [
      { src: previewShot('ble-live.webp'), caption: 'The landing page: a reader for GLP 0x1808' },
      { src: previewShot('ble-1.webp'), caption: 'After a sync: meter identity, battery and four summaries' },
      { src: previewShot('ble-2.webp'), caption: 'The history table, each row with its raw frame' },
    ],
  },
  {
    id: 'sokeripeer',
    index: '12',
    name: 'SokeriPeer',
    discipline: 'Share',
    platform: 'WebRTC · no server',
    tagline: 'Follow glucose without the cloud.',
    description:
      'Two browsers, one one-time pairing code and an encrypted peer-to-peer channel: the phone with the readings streams them to a parent or partner directly. No account, no rendezvous service, no stored history — and both screens derive the same emoji and six-digit code, so the channel can be checked by eye before anything is trusted.',
    features: [
      'AES-256-GCM over DTLS, keyed by an ephemeral ECDH P-256 exchange',
      'Invite and reply codes carry the offer themselves; no signaling server exists',
      'Live value, trend, chart, time in range and delivery counters, with an optional PIN',
    ],
    tags: ['WebRTC', 'E2E encryption', 'Zero storage'],
    accent: '#D9502B',
    accentSoft: 'rgba(217, 80, 43, 0.13)',
    live: 'https://erdalbirinci.github.io/SokeriPeer/',
    repo: 'https://github.com/ErdalBirinci/SokeriPeer',
    tryLink: 'https://erdalbirinci.github.io/SokeriPeer/',
    docsLink: 'https://github.com/ErdalBirinci/SokeriPeer#architecture',
    storage: 'Memory only; preferences in localStorage',
    leavesDevice: 'Only to the paired browser',
    statusJson: false,
    preview: [
      { src: previewShot('peer-live.webp'), caption: 'The landing page: follow glucose without the cloud' },
      { src: previewShot('peer-1.webp'), caption: 'The follower dashboard and its delivery counters' },
      { src: previewShot('peer-2.webp'), caption: 'The pairing: one code, one reply, one verified channel' },
    ],
  },
  {
    id: 'sokerisynth',
    index: '13',
    name: 'SokeriSynth',
    discipline: 'Hear',
    platform: 'Web Audio · installable PWA',
    tagline: 'Hear the trend, skip the alarm.',
    description:
      'Turns the CGM curve into a quiet musical line: steady and in range is silence, a fall sinks down a pentatonic ladder, a rise climbs it, and urgency tightens the pulse. Three synth voices, Nightscout or any JSON feed, a window summary — a continuous sense of direction instead of another alert.',
    features: [
      'Pitch from the rate of change, urgency from position, and silence as a positive signal',
      'Nightscout, any JSON feed, manual readings and six scripted scenarios to learn the sound',
      'Screen wake lock, reduced-motion support and an offline, installable shell',
    ],
    tags: ['Web Audio', 'Sonification', 'Nightscout'],
    accent: '#0F6B58',
    accentSoft: 'rgba(15, 107, 88, 0.12)',
    live: 'https://erdalbirinci.github.io/SokeriSynth/',
    repo: 'https://github.com/ErdalBirinci/SokeriSynth',
    tryLink: 'https://erdalbirinci.github.io/SokeriSynth/',
    docsLink: 'https://github.com/ErdalBirinci/SokeriSynth#how-the-trend-is-computed',
    storage: 'localStorage for settings; readings in memory',
    leavesDevice: 'Only your Nightscout, if you add one',
    statusJson: false,
    preview: [
      { src: previewShot('synth-live.webp'), caption: 'The landing page: hear the trend, skip the alarm' },
      { src: previewShot('synth-1.webp'), caption: 'The session summary: average, CV, TIR and GMI' },
      { src: previewShot('synth-2.webp'), caption: 'The pitch ladder: direction, rate and urgency' },
    ],
  },
  {
    id: 'sokericycle',
    index: '14',
    name: 'SokeriCycle',
    discipline: 'Map',
    platform: 'React · encrypted local vault',
    tagline: 'Find the days your insulin needs rise.',
    description:
      'Pairs CGM history and insulin doses with cycle days, learns the personal luteal window behind higher needs and projects it onto the coming cycle. Everything lives in an AES-256-GCM vault in the browser, with a data-quality audit before the map is shown and a FHIR R4 bundle for the care team.',
    features: [
      'A per-cycle-day insulin index with a paired effect estimate, confidence interval and p-value',
      'Natural, contraception, perimenopause and irregular-cycle contexts, each with honest limits',
      'Encrypted .sokericycle transfer, passkey quick unlock and a print-ready clinician report',
    ],
    tags: ['Cycle map', 'Encrypted vault', 'FHIR R4'],
    accent: '#7A2E4A',
    accentSoft: 'rgba(122, 46, 74, 0.12)',
    live: 'https://erdalbirinci.github.io/SokeriCycle/',
    repo: 'https://github.com/ErdalBirinci/SokeriCycle',
    tryLink: 'https://erdalbirinci.github.io/SokeriCycle/',
    docsLink: 'https://github.com/ErdalBirinci/SokeriCycle#how-the-engine-works',
    storage: 'An encrypted vault in your browser',
    leavesDevice: 'No',
    statusJson: false,
    preview: [
      { src: previewShot('cycle-live.webp'), caption: 'The landing page: a cycle map for insulin needs' },
      { src: previewShot('cycle-1.webp'), caption: 'The learned window, mean uplift and insulin index' },
      { src: previewShot('cycle-2.webp'), caption: 'Where the requirement rises, by cycle day' },
    ],
  },
]

export const projectById = (id: string | null | undefined) =>
  projects.find((project) => project.id === id)
