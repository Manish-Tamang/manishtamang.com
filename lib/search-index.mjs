import { readFile, writeFile } from "node:fs/promises"

const dropped = ["script", "style", "svg", "template", "noscript", "nav", "button", "select", "iframe", "math"]
const tag = (names) => new RegExp(`</?(?:${names})(?=[\\s/>])(?:"[^"]*"|'[^']*'|[^'">])*>`, "gi")
const block = tag(
  "address|article|aside|blockquote|br|dd|details|div|dl|dt|figcaption|figure|footer|form|h[1-6]|header|hr|img|input|label|li|main|ol|p|pre|section|summary|table|tbody|td|textarea|th|thead|time|tr|ul|video",
)
const anyTag = tag("[a-z][\\w-]*")
const blockSpan = /<span\b[^>]*\bclass="(?:[^"]*\s)?block(?:\s[^"]*)?"[^>]*>/gi
const hiddenText = /<span\b[^>]*\bclass="(?:[^"]*\s)?sr-only(?:\s[^"]*)?"[^>]*>[^<]*<\/span>/gi
const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", mdash: "—", ndash: "–" }

const decode = (text) =>
  text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (match, hex, decimal, name) => {
    if (hex) return String.fromCodePoint(parseInt(hex, 16))
    if (decimal) return String.fromCodePoint(Number(decimal))
    return entities[name] ?? match
  })

export function pageText(html) {
  const start = html.search(/<main\b/i)
  const end = html.lastIndexOf("</main>")
  if (start < 0 || end < start) return ""

  let main = html.slice(start, end).replace(/<!--[\s\S]*?-->/g, "")
  main = main.replace(/<details\b[^>]*\bdata-search-skip\b[\s\S]*?<\/details>/gi, "\n")
  for (const name of dropped) main = main.replace(new RegExp(`<${name}\\b[\\s\\S]*?</${name}>`, "gi"), "\n")

  const lines = main
    .replace(/\s+/g, " ")
    .replace(block, "\n")
    .replace(hiddenText, "")
    .replace(blockSpan, "\n")
    .replace(anyTag, "")
    .split("\n")
    .map((line) => decode(line).replace(/\s+/g, " ").trim())
    .filter((line) => /[\p{L}\p{N}]/u.test(line))
  return [...new Set(lines)].join("\n")
}

export function pageDescription(html) {
  const meta = html.match(/<meta\b[^>]*\bname="description"[^>]*>/i)?.[0]
  return decode(meta?.match(/\bcontent="([^"]*)"/i)?.[1] ?? "")
}

export function searchIndex() {
  return {
    name: "search-index",
    hooks: {
      "astro:build:generated": async ({ dir, logger }) => {
        const file = new URL("search.json", dir)
        const entries = JSON.parse(await readFile(file, "utf8"))
        let indexed = 0
        await Promise.all(
          entries.map(async (entry) => {
            const path = entry.href.slice(1)
            const read = (page) => readFile(new URL(page, dir), "utf8")
            const html = await read(path ? `${path}/index.html` : "index.html")
              .catch(() => read(`${path}.html`))
              .catch(() => "")
            entry.body = pageText(html)
            entry.text ||= pageDescription(html)
            if (entry.body) indexed++
          }),
        )
        await writeFile(file, JSON.stringify(entries))
        logger.info(`Indexed the text of ${indexed} of ${entries.length} pages`)
      },
    },
  }
}
