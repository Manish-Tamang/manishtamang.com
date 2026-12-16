import { writeFileSync } from "node:fs"

const source =
  "https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/NPL/ADM0/geoBoundaries-NPL-ADM0_simplified.geojson"
const cell = 0.1
const samples = 3
const minCoverage = 2

const geojson = await (await fetch(source)).json()
const geometry = geojson.features[0].geometry
const rings = (geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates).map((polygon) => polygon[0])
const points = rings.flat()

const west = Math.min(...points.map(([lon]) => lon))
const east = Math.max(...points.map(([lon]) => lon))
const south = Math.min(...points.map(([, lat]) => lat))
const north = Math.max(...points.map(([, lat]) => lat))
const squash = Math.cos((((north + south) / 2) * Math.PI) / 180)

const cols = Math.ceil(((east - west) * squash) / cell)
const rows = Math.ceil((north - south) / cell)

const inside = (lon, lat) => {
  let hit = false
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i]
      const [xj, yj] = ring[j]
      if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) hit = !hit
    }
  }
  return hit
}

const grid = []
for (let row = 0; row < rows; row++) {
  let line = ""
  for (let col = 0; col < cols; col++) {
    let covered = 0
    for (let sy = 0; sy < samples; sy++) {
      for (let sx = 0; sx < samples; sx++) {
        const lon = west + ((col + (sx + 0.5) / samples) * cell) / squash
        const lat = north - (row + (sy + 0.5) / samples) * cell
        if (inside(lon, lat)) covered++
      }
    }
    line += covered >= minCoverage ? "#" : "."
  }
  grid.push(line.replace(/\.+$/, ""))
}

const output = `export const nepalPixels = {
  west: ${west.toFixed(4)},
  north: ${north.toFixed(4)},
  cell: ${cell},
  squash: ${squash.toFixed(5)},
  cols: ${cols},
  rows: [
${grid.map((line) => `    "${line}",`).join("\n")}
  ],
}
`

writeFileSync(new URL("../data/nepal-pixels.ts", import.meta.url), output)
console.log(`${cols}×${rows}, ${grid.join("").split("#").length - 1} pixels`)
