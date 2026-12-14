import { site } from "@/lib/site"
import { postPath, type Post } from "@/lib/blog"

const FENCE = /^\s*(`{3,}|~{3,})/

export function plainBody(body: string) {
  const parts: { code: boolean; text: string }[] = []
  let fence: string | null = null

  for (const line of body.split("\n")) {
    const marker = line.match(FENCE)?.[1]
    const code = fence !== null || marker !== undefined
    const last = parts.at(-1)
    if (last && last.code === code) last.text += `\n${line}`
    else parts.push({ code, text: line })

    if (fence === null && marker) fence = marker
    else if (fence !== null && marker && line.trim() === marker && marker[0] === fence[0] && marker.length >= fence.length) fence = null
  }

  return parts
    .map(({ code, text }) =>
      code
        ? text
        : text
            .replace(/^(?:import|export)\s.+$/gm, "")
            .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
            .replace(/^<\/?(?:Steps|Callout|Figure|Grid|Details)(?:\s[^>]*)?>[ \t]*$/gm, "")
            .replace(/^<([A-Z]\w*)[\s\S]*?(?:\/>|<\/\1>)[ \t]*$/gm, "")
            .replace(/^<\/?div(?:\s[^>]*)?>[ \t]*$/gm, ""),
    )
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

export const markdownPath = (post: Post) => `/blog/${post.id}.md`

export function postMarkdown(post: Post) {
  const { title, description, date } = post.data
  const url = `${site.url}${postPath(post)}`
  const published = date.toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" })

  return [
    `# ${title}`,
    description,
    `By ${site.name} · ${published} · ${url}`,
    "---",
    plainBody(post.body ?? ""),
    "",
  ]
    .filter((part) => part !== undefined)
    .join("\n\n")
}
