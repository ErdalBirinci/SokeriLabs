import records from './projects.json'
import type { CategoryId } from './categories'

export type Preview = { src: string; caption: string }

/** How a tool runs, for the filter row above the grid. */
export type Group = 'browser' | 'android' | 'installable' | 'offline'

export type Project = {
  id: string
  index: string
  name: string
  discipline: string
  platform: string
  tagline: string
  /** What the tool does not do, and where its output stops being usable. */
  safety: string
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
  /** The licence the repository publishes; null when it states none. */
  licence: 'MIT' | null
  /** Where the tool sits in an ordinary day: used by the day map and the card. */
  moment: { hour: number; note: string }
  groups: Group[]
  /** The problems this tool answers, from `categories.json`. */
  categories: CategoryId[]
  preview: Preview[]
}

// The JSON keeps the bare file name so the static page builder, which runs
// outside Vite, can read the same list. The deployed base path is applied here,
// once, rather than in every consumer.
type ProjectRecord = Omit<Project, 'preview'> & { preview: Array<{ file: string; caption: string }> }

const previewShot = (file: string) => `${import.meta.env.BASE_URL}preview/${file}`

export const projects: Project[] = (records as unknown as ProjectRecord[]).map((project) => ({
  ...project,
  preview: project.preview.map((shot) => ({ src: previewShot(shot.file), caption: shot.caption })),
}))

export const projectById = (id: string | null | undefined) =>
  projects.find((project) => project.id === id)

/** The static page the build writes for a tool, for sharing outside the hub. */
export const toolPage = (id: string) => `${import.meta.env.BASE_URL}tools/${id}/`
