import { projectById, projects } from './projects'

/**
 * Six ways into the same nineteen tools. A step names a project id and one
 * reason; the link is always the tool's own live site, never a copy here.
 * The ids are checked when this module loads, so a renamed tool breaks the
 * build instead of leaving a dead suggestion on the page.
 */
export type PathStep = {
  toolId: string
  reason: string
}

export type GuidedPath = {
  id: string
  label: string
  intro: string
  steps: PathStep[]
}

export const paths: GuidedPath[] = [
  {
    id: 'newly-diagnosed',
    label: 'Newly diagnosed',
    intro: 'The three that explain the most, in the order a first month asks for them.',
    steps: [
      {
        toolId: 'sokeriquest',
        reason: 'Replay a day before you live it, so the first week is practice rather than surprise.',
      },
      {
        toolId: 'sokeriplate',
        reason: 'Keep the meals you actually ate, and let the fourth hour show up on its own.',
      },
      {
        toolId: 'sokerireport',
        reason: 'Turn a fortnight of readings into one page for the first follow-up.',
      },
    ],
  },
  {
    id: 'parent-or-partner',
    label: 'Parent or partner',
    intro: 'For the person who watches, drives and worries — without an account in the middle.',
    steps: [
      {
        toolId: 'sokerishield',
        reason: 'A structured sick-day check at 3 a.m., with the numbers that led to the answer.',
      },
      {
        toolId: 'sokeripeer',
        reason: 'Follow the reading from the next room over a direct, encrypted link.',
      },
      {
        toolId: 'sokeriid',
        reason: 'Put the insulin and the emergency contact where a stranger will look first.',
      },
    ],
  },
  {
    id: 'frequent-traveller',
    label: 'Frequent traveller',
    intro: 'For the weeks with a clock change, a training session and an airport laptop.',
    steps: [
      {
        toolId: 'sokerijet',
        reason: 'Move a once-daily basal dose across time zones, hour by hour.',
      },
      {
        toolId: 'sokerisport',
        reason: 'Plan the fuel and the temporary basal before the first session away.',
      },
      {
        toolId: 'sokeriextension',
        reason: 'Keep the reading in the toolbar on the browser you sign in to.',
      },
    ],
  },
  {
    id: 'appointment',
    label: 'Appointment coming up',
    intro: 'Walk in with the last three months already sorted, and one question worth asking.',
    steps: [
      {
        toolId: 'sokerireport',
        reason: 'Print the one page the clinic asks for, without uploading a file.',
      },
      {
        toolId: 'sokeritune',
        reason: 'Bring a tested what-if instead of a hunch about a ratio.',
      },
      {
        toolId: 'sokeriplate',
        reason: 'Show which meals keep climbing at the fourth hour.',
      },
    ],
  },
  {
    id: 'pregnancy',
    label: 'Pregnancy, or planning one',
    intro: 'For the glucose checks, the meals and the everyday tracking a pregnancy adds.',
    steps: [
      {
        toolId: 'sokeripregnant',
        reason: 'Keep your own glucose readings against the range your team gave you, and print the appointment summary.',
      },
      {
        toolId: 'sokeriplate',
        reason: 'Remember the meals that keep rising later, so the pattern is there at the next check.',
      },
      {
        toolId: 'sitemap',
        reason: 'Note where each sensor, set or injection went, week by week.',
      },
    ],
  },
  {
    id: 'young-child',
    label: 'A young child with type 1',
    intro: 'For the colouring table, the first questions and the calm of a sick day.',
    steps: [
      {
        toolId: 'sokerikids',
        reason: 'Colour, play and read stories that make type 1 feel less strange.',
      },
      {
        toolId: 'sokeriquest',
        reason: 'Replay a day together as a game before it happens for real.',
      },
      {
        toolId: 'sokerishield',
        reason: 'Use a structured sick-day check when a fever or a low needs a calm plan.',
      },
    ],
  },
]

export function stepsOf(path: GuidedPath) {
  return path.steps.map((step) => {
    const project = projectById(step.toolId)
    if (!project) throw new Error(`The path “${path.id}” names an unknown tool: ${step.toolId}`)
    return { ...step, project }
  })
}

/** Throws during development and the build test if a path points at nothing. */
export function checkPaths() {
  if (paths.length !== 6) throw new Error('Every starting path must be present')
  for (const path of paths) {
    if (path.steps.length !== 3) throw new Error(`The path “${path.id}” must have three steps`)
    for (const step of path.steps) {
      if (!projects.some((project) => project.id === step.toolId)) {
        throw new Error(`The path “${path.id}” names an unknown tool: ${step.toolId}`)
      }
      if (!step.reason.trim()) throw new Error(`A step in “${path.id}” has no reason`)
    }
  }
}

checkPaths()
