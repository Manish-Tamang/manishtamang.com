const shells = new Set(["bash", "sh", "shell", "zsh"])
const pattern = /<you(?:r[^<>\n]*)?>/g
const blue = "--shiki-light:#0969DA;--shiki-dark:#4493F8"

export const placeholders = {
  name: "placeholders",
  line(node) {
    if (!shells.has(this.options.lang)) return

    const chars = []
    for (const span of node.children) {
      if (span.type !== "element") continue
      const text = span.children.map((child) => child.value ?? "").join("")
      for (const char of text.split("")) chars.push({ char, style: span.properties.style })
    }

    const text = chars.map(({ char }) => char).join("")
    const matches = [...text.matchAll(pattern)]
    if (!matches.length) return

    for (const match of matches) {
      for (let i = match.index; i < match.index + match[0].length; i++) chars[i].style = blue
    }

    const children = []
    for (const { char, style } of chars) {
      const last = children.at(-1)
      if (last && last.properties.style === style) last.children[0].value += char
      else children.push({ type: "element", tagName: "span", properties: { style }, children: [{ type: "text", value: char }] })
    }
    node.children = children
  },
}
