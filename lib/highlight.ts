const colours = ["var(--blue)", "#2a78d6", "var(--green)", "var(--pink)", "var(--orange)", "var(--highlight)"]

export function highlighter() {
  let index = 0
  return () => `--hl: ${colours[index++ % colours.length]}`
}
