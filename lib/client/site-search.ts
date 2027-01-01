type Entry = { title: string; href: string; type: string; text: string; body: string }

export type Result = Pick<Entry, "title" | "href" | "text">
export type Group = { label: string; results: Result[] }

const LABELS: Record<string, string> = {
  Page: "Pages",
  Post: "Posts",
  Docs: "Posts",
  Project: "Projects",
  Design: "Design system",
}
const LISTINGS = new Set(["/", "/blog", "/projects", "/slashes", "/design-system"])
const QUICK = ["/about", "/projects", "/blog", "/photos", "/uses", "/contact"]

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

export const wordStart = (words: string[], flags = "iu") =>
  new RegExp(`(?<![\\p{L}\\p{N}])(${words.map(escape).join("|")})`, flags)

const fragment = (line: string, at: number) => {
  const phrase = line.slice(at).split(" ").slice(0, 5).join(" ")
  return `#:~:text=${encodeURIComponent(phrase).replace(/-/g, "%2D")}`
}

const excerpt = (line: string, at: number) => {
  if (at < 40) return line.slice(0, 200)
  const start = line.indexOf(" ", at - 30) + 1
  return `…${line.slice(start > at ? at : start, at + 170)}`
}

export function createSearch(entries: Entry[]) {
  const quick: Group[] = [
    { label: "Pages", results: QUICK.flatMap((href) => entries.find((entry) => entry.href === href) ?? []) },
    { label: "Latest posts", results: entries.filter(({ type }) => type === "Post").slice(0, 4) },
  ]

  const locate = (entry: Entry, patterns: RegExp[], phrase: RegExp): Result => {
    let best = { line: "", at: 0, score: 0 }
    for (const line of entry.body.split("\n")) {
      const hits = patterns.map((pattern) => line.search(pattern)).filter((at) => at >= 0)
      if (!hits.length) continue
      const exact = line.search(phrase)
      const score = hits.length + (exact >= 0 ? 10 : 0)
      if (score > best.score) best = { line, at: exact >= 0 ? exact : Math.min(...hits), score }
    }
    if (!best.score) return entry
    return { ...entry, text: excerpt(best.line, best.at), href: entry.href + fragment(best.line, best.at) }
  }

  const describe = (entry: Entry, phrase: RegExp, patterns: RegExp[]): Result => {
    const at = [phrase, ...patterns].map((pattern) => entry.text.search(pattern)).find((index) => index >= 0) ?? 0
    return { ...entry, text: excerpt(entry.text, at) }
  }

  return (query: string): { groups: Group[]; total: number; words: string[] } => {
    const text = query.toLowerCase().trim().replace(/\s+/g, " ")
    const words = [...new Set(text.split(" ").filter((word) => /[\p{L}\p{N}]/u.test(word)))]
    if (!text) return { groups: quick, total: 0, words }
    if (!words.length) return { groups: [], total: 0, words }

    const patterns = words.map((word) => wordStart([word]))
    const phrase = wordStart([text])

    const all = entries.flatMap((entry) => {
      let points = 0
      let summary = true
      for (const pattern of patterns) {
        const title = pattern.test(entry.title)
        const description = pattern.test(entry.text)
        if (!title && !description) {
          if (!pattern.test(entry.body)) return []
          summary = false
        }
        points += title ? 20 : description ? 5 : 1
      }
      const title = entry.title.toLowerCase()
      if (title === text) points += 100
      else if (title.startsWith(text)) points += 30
      if (words.length > 1 && phrase.test(entry.title)) points += 20
      else if (words.length > 1 && phrase.test(entry.body)) points += 3
      return { entry, points, summary }
    })
    const direct = all.filter(({ entry, summary }) => summary || !LISTINGS.has(entry.href))
    const found = direct.length ? direct : all
    found.sort((a, b) => b.points - a.points)

    const groups = new Map<string, Result[]>()
    for (const { entry, summary } of found) {
      const label = LABELS[entry.type]
      const result = summary ? describe(entry, phrase, patterns) : locate(entry, patterns, phrase)
      groups.set(label, [...(groups.get(label) ?? []), result])
    }
    return { groups: [...groups].map(([label, results]) => ({ label, results })), total: found.length, words }
  }
}
