export function barcode(seed: string, width: number) {
  let hash = [...seed].reduce((total, char) => (total * 31 + char.charCodeAt(0)) >>> 0, 7)
  const shadows: string[] = []
  for (let x = 0; x <= width; ) {
    shadows.push(`${x}px 0 0 1px currentColor`)
    hash = (hash * 1103515245 + 12345) >>> 0
    x += 2 + ((hash >>> 16) % 4)
  }
  return shadows.join(", ")
}
