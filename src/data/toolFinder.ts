export type Option = {
  label: string
  scores: Record<string, number>
}

export type Question = {
  id: string
  prompt: string
  hint: string
  options: Option[]
}

/**
 * The scoring table. The words a visitor reads come from the dictionary; these
 * English labels stay because every option's score is attached to its position
 * in this list, and a shared result carries positions, never words. That is what
 * lets one result link open correctly in either language.
 */
export const questions: Question[] = [
  {
    id: 'moment',
    prompt: 'Where does type 1 ask the most of you?',
    hint: 'Pick the moment you would fix first.',
    options: [
      { label: 'Behind the wheel', scores: { sokeripilot: 3, sokeriextension: 1 } },
      { label: 'In front of a browser', scores: { sokeriextension: 3, sokerireport: 1 } },
      { label: 'Around a training session', scores: { sokerisport: 3, sokeriquest: 1 } },
      { label: 'Three hours after a meal', scores: { sokeriplate: 3, sokerisport: 1 } },
      { label: 'On a long flight', scores: { sokerijet: 3 } },
      { label: 'A sick day, at 3 a.m.', scores: { sokerishield: 3 } },
      { label: 'In an emergency, when I cannot speak for myself', scores: { sokeriid: 3 } },
      { label: 'During pregnancy, before a check', scores: { sokeripregnant: 3, sokerireport: 1 } },
      { label: 'A quiet afternoon with a young child', scores: { sokerikids: 3, sokeriquest: 1 } },
    ],
  },
  {
    id: 'goal',
    prompt: 'What would you want it to do?',
    hint: 'Not what it should measure — what it should change.',
    options: [
      { label: 'Show me one number, at a glance', scores: { sokeriextension: 3, sokeripilot: 2 } },
      { label: 'Give me a plan I can argue with', scores: { sokerisport: 3, sokerijet: 2, sokerishield: 1 } },
      { label: 'Remember what actually happened', scores: { sokeriplate: 3, sokericycle: 1 } },
      { label: 'Hand my clinic one page', scores: { sokerireport: 3, sokericycle: 1, sokeripregnant: 1 } },
      { label: 'Let me test a change before I make it', scores: { sokeritune: 3, sokerishield: 1 } },
      { label: 'Get my own meter data out', scores: { sokerible: 3 } },
      { label: 'Let someone else follow along', scores: { sokeripeer: 3 } },
      { label: 'Help me understand why', scores: { sokeriquest: 3, sokeriplate: 1 } },
      { label: "Show my glucose against my team's range", scores: { sokeripregnant: 3, sokerireport: 1 } },
      { label: 'Help a young child talk about type 1', scores: { sokerikids: 3, sokeriquest: 1 } },
    ],
  },
  {
    id: 'device',
    prompt: 'How do you want to run it?',
    hint: 'Every one of them works without an account.',
    options: [
      { label: 'On a car screen', scores: { sokeripilot: 3 } },
      { label: 'In a browser tab', scores: { sokeriextension: 3, sokerireport: 1, sokerible: 1 } },
      { label: 'Install it like an app', scores: { sokerisport: 2, sokeriplate: 3, sokerijet: 1, sokerisynth: 1, sokeripregnant: 2, sokerikids: 2 } },
      {
        label: 'Anything that works offline',
        scores: {
          sokerisport: 2,
          sokeriplate: 1,
          sokeriquest: 2,
          sokerireport: 1,
          sokerijet: 1,
          sokerishield: 1,
          sokeripregnant: 2,
          sokerikids: 2,
        },
      },
      { label: 'Through sound, not a screen', scores: { sokerisynth: 3 } },
    ],
  },
]

/** One answer per question: the chosen option's position, or null for skipped. */
export type Answers = Array<number | null>

export const emptyAnswers = (): Answers => questions.map(() => null)

export function scoreAnswers(answers: Answers): Record<string, number> {
  const totals: Record<string, number> = {}
  answers.forEach((answer, index) => {
    if (answer === null) return
    const option = questions[index]?.options[answer]
    if (!option) return
    Object.entries(option.scores).forEach(([id, value]) => {
      totals[id] = (totals[id] ?? 0) + value
    })
  })
  return totals
}

export type Match = { id: string; score: number }

/** Every candidate, best first, so the result can name a runner-up. */
export function rankMatches(answers: Answers): Match[] {
  return Object.entries(scoreAnswers(answers))
    .map(([id, score]) => ({ id, score }))
    .filter((match) => match.score > 0)
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
}

export function bestMatch(answers: Answers): Match | null {
  return rankMatches(answers)[0] ?? null
}

/** `1..0` — the positions only, so the same link means the same result in any language. */
export const answerCode = (answers: Answers) =>
  answers.map((answer) => (answer === null ? '' : String(answer))).join('.')

/**
 * A shared code is accepted only when it has one part per question and every
 * position exists, so an edited address cannot point at a missing option.
 */
export function parseAnswerCode(code: string): Answers | null {
  const parts = code.split('.')
  if (parts.length !== questions.length) return null
  const answers: Answers = parts.map((part, index) => {
    if (part === '') return null
    if (!/^\d+$/.test(part)) return null
    const position = Number(part)
    return questions[index]?.options[position] ? position : null
  })
  return answers.some((answer) => answer !== null) ? answers : null
}
