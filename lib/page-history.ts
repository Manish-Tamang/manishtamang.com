import { execFileSync } from "node:child_process"
import { pageUpdated } from "@/data/page-dates"

export const repoUrl = "https://github.com/Manish-Tamang/manishtamang.com"
const branch = "astro-rebuild"
const shown = 10

export interface Revision {
  hash: string
  short: string
  date: string
  subject: string
}

export interface PageHistory {
  updated?: string
  latest?: Revision
  revisions: Revision[]
  total: number
  moreUrl: string
}

const extraPaths: Record<string, string[]> = {
  "/now": ["data/slash-pages.ts"],
  "/changelog": ["data/slash-pages.ts"],
  "/slashes": ["data/slash-pages.ts"],
  "/projects": ["content/projects"],
}

function git(args: string[], timeout = 10_000) {
  try {
    return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout, maxBuffer: 16 * 1024 * 1024 })
  } catch {
    return null
  }
}

let complete: boolean | undefined

function hasFullHistory() {
  if (complete !== undefined) return complete
  const isShallow = () => git(["rev-parse", "--is-shallow-repository"])?.trim()
  if (isShallow() === "true") {
    const ref = process.env.VERCEL_GIT_COMMIT_REF ?? branch
    git(["fetch", "--quiet", "--unshallow", repoUrl, ref], 60_000)
  }
  complete = isShallow() === "false"
  return complete
}

function pathsFor(route: string) {
  const name = route.slice(1)
  return [`pages/${name}`, `app/${name}`, `components/${name}`, `data/${name}.ts`, `data/${name}.json`, ...(extraPaths[route] ?? [])]
}

function tidy(message: string) {
  const text = message.replace(/^[\w-]+(\([^)]*\))?!?:\s*/, "") || message
  return text.charAt(0).toUpperCase() + text.slice(1)
}

const cache = new Map<string, PageHistory>()

export function getPageHistory(route: string): PageHistory {
  const cached = cache.get(route)
  if (cached) return cached

  const fallback = pageUpdated[route]
  const moreUrl = `${repoUrl}/commits/${branch}/pages${route}`
  let history: PageHistory = { updated: fallback, revisions: [], total: 0, moreUrl }

  if (fallback && hasFullHistory()) {
    const log = git(["log", "--no-merges", "--format=%H%x1f%h%x1f%cs%x1f%s", "--", ...pathsFor(route)])
    const all = (log ?? "")
      .split("\n")
      .filter(Boolean)
      .map((line) => {
        const [hash, short, date, message] = line.split("\x1f")
        return { hash, short, date, message }
      })
      .filter(({ message }) => !/^chore\b/i.test(message))
      .map(({ message, ...rest }) => ({ ...rest, subject: tidy(message) }))

    if (all.length) {
      history = { updated: all[0].date, latest: all[0], revisions: all.slice(0, shown), total: all.length, moreUrl }
    }
  }

  cache.set(route, history)
  return history
}
