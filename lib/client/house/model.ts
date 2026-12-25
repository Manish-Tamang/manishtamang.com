// My village home in Amtek, Bhojpur: the thatched red mud house, the cream
// house with the tin roof, the cow shed and the corn rack around one yard.
// Placed from a satellite view: the red house looks across the yard at the cow
// shed, and the tin house stands along the terrace edge between them.
// Units are roughly metres. +z is uphill, -z is down to the lower terrace.
import { createMesh, type Vec } from "./mesh"

const RED = 0xb9633f
const RED_DARK = 0x9a4b33
const MUD = 0xc99468
const CREAM = 0xd9cba0
const STONE = [0xb98f64, 0xa9835c, 0xc79f6e, 0x94806a, 0xb5825a]
const WOOD = 0x8a7056
const WOOD_DARK = 0x4c3a2e
const BAMBOO = 0xb58f5c
const THATCH = [0x938676, 0x8c7f6f, 0x998c7c, 0x877a6b]
const CORN = [0xe2c795, 0xd3b17c, 0xeed9ae, 0xc6a36c]
const PUMPKIN = [0xc99a52, 0xb9ab7a, 0xd8a878]

export function buildHouse() {
  const mesh = createMesh()
  const { rand, tri, quad, at, box, pole, blob } = mesh
  const pick = <T,>(list: T[]) => list[Math.floor(rand(0, list.length))]

  /** Thatch laid over a cross-section, with a thick shaggy edge and roof poles poking out. */
  const thatch = (outline: [number, number][], z0: number, z1: number, rows: number, thick = 0.34) => {
    const grid = Array.from({ length: rows + 1 }, (_, row) =>
      outline.map(([x, y]): Vec => [x + rand(-0.06, 0.06), y + rand(-0.07, 0.07), z0 + ((z1 - z0) * row) / rows + rand(-0.07, 0.07)]),
    )
    const under = (p: Vec): Vec => [p[0] * 0.97, p[1] - thick, p[2]]
    for (let row = 0; row < rows; row++) {
      for (let i = 0; i < outline.length - 1; i++) {
        const [a, b, c, d] = [grid[row][i], grid[row][i + 1], grid[row + 1][i + 1], grid[row + 1][i]]
        tri(a, b, c, pick(THATCH), 0.06)
        tri(a, c, d, pick(THATCH), 0.06)
        quad(under(a), under(b), under(c), under(d), 0x5f4433)
      }
    }
    const fringe = (a: Vec, b: Vec) => {
      quad(a, b, under(b), under(a), 0x85745f)
      for (let i = 0; i < 4; i++) {
        const point = (t: number, drop: number): Vec => [
          a[0] + (b[0] - a[0]) * t,
          a[1] + (b[1] - a[1]) * t - drop,
          a[2] + (b[2] - a[2]) * t,
        ]
        tri(point(i / 4, thick * 0.8), point((i + 1) / 4, thick * 0.8), point((i + rand(0.2, 0.8)) / 4, thick + rand(0.08, 0.24)), 0x74604c, 0.15)
      }
    }
    for (const row of [0, rows]) for (let i = 0; i < outline.length - 1; i++) fringe(grid[row][i], grid[row][i + 1])
    for (const i of [0, outline.length - 1]) for (let row = 0; row < rows; row++) fringe(grid[row][i], grid[row + 1][i])
  }

  /** A gable roof cross-section with a soft, rounded ridge. */
  const gable = (half: number, eave: number, ridge: number): [number, number][] =>
    [-1, -0.68, -0.36, -0.12, 0.12, 0.36, 0.68, 1].map((t) => [t * half, eave + (ridge - eave) * (1 - Math.abs(t) ** 1.18)])

  const stones = (x0: number, x1: number, y0: number, y1: number, z: number, height = 0.26) => {
    for (let y = y0; y < y1 - 0.05; y += height) {
      for (let x = x0; x < x1 - 0.1; ) {
        const w = Math.min(rand(0.35, 0.85), x1 - x)
        box(x + 0.02, y + 0.02, z - 0.2, x + w - 0.02, Math.min(y1, y + height - 0.02), z + rand(0.02, 0.12), pick(STONE), 0.1)
        x += w
      }
    }
  }

  const pumpkin = (x: number, y: number, z: number, r: number) => {
    blob([x, y + r * 0.78, z], [r, r * 0.8, r], pick(PUMPKIN), 0.05)
    pole([x, y + r * 1.4, z], [x + 0.05, y + r * 1.8, z], 0.04, 0x7d7a45)
  }

  /** A doko, the bamboo basket. */
  const basket = (x: number, y: number, z: number, r: number, h: number) => {
    const sides = 8
    const ring = (i: number, t: number, grow = 0): Vec => {
      const a = (i / sides) * Math.PI * 2
      const radius = r * (0.5 + 0.5 * t) + grow
      return [x + Math.cos(a) * radius, y + h * t, z + Math.sin(a) * radius]
    }
    for (let band = 0; band < 4; band++)
      for (let i = 0; i < sides; i++)
        quad(ring(i, band / 4), ring(i + 1, band / 4), ring(i + 1, (band + 1) / 4), ring(i, (band + 1) / 4), (i + band) % 2 ? 0xc39c63 : 0x9b7747)
  }

  const cloth = (x: number, y: number, z: number, w: number, h: number, color: number) => {
    quad([x, y, z], [x + w, y, z + 0.04], [x + w * 1.1, y - h, z + 0.12], [x + w * 0.1, y - h * 0.93, z], color)
    tri([x, y, z], [x + w, y, z + 0.04], [x + w / 2, y + 0.12, z], color)
  }

  const banana = (x: number, y: number, z: number, h: number) => {
    pole([x, y, z], [x + rand(-0.2, 0.2), y + h, z], 0.17, 0xa9a35c, 0.09)
    const turn = rand(0, 6)
    for (let leaf = 0; leaf < 8; leaf++) {
      const a = turn + leaf * 0.79 + rand(-0.2, 0.2)
      const length = rand(1.5, 2.2)
      const rise = rand(0.5, 1.2)
      const spine = (t: number): Vec => [x + Math.cos(a) * length * t, y + h + rise * Math.sin(t * 2.5) - t * t * 0.55, z + Math.sin(a) * length * t]
      const edge = (t: number, side: number): Vec => {
        const p = spine(t)
        const w = Math.sin(Math.min(1, t * 1.15 + 0.08) * Math.PI) * 0.34 * side
        return [p[0] - Math.sin(a) * w, p[1] - Math.abs(w) * 0.45, p[2] + Math.cos(a) * w]
      }
      const green = leaf === 7 ? 0xb8a24e : pick([0x6f9a3c, 0x5f8a38, 0x86ab48])
      for (let i = 0; i < 4; i++)
        for (const side of [-1, 1]) quad(spine(i / 4), spine((i + 1) / 4), edge((i + 1) / 4, side), edge(i / 4, side), green, 0.08)
    }
  }

  const tree = (x: number, y: number, z: number, h: number) => {
    pole([x, y, z], [x + 0.2, y + h * 0.6, z], 0.16, 0x86705a, 0.09)
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05
      const r = i ? h * 0.2 : 0
      blob([x + 0.15 + Math.cos(a) * r, y + h * (0.72 + (i % 3) * 0.1), z + Math.sin(a) * r], [h * 0.2, h * 0.16, h * 0.2], pick([0x64803d, 0x57743a, 0x778c45]), 0.24)
    }
  }

  // ── The hillside ──────────────────────────────────────────────────────────
  const smooth = (a: number, b: number, v: number) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)
  }
  const height = (_x: number, z: number) => smooth(4.6, 6.2, z) * 0.5
  // The yard ends in a dry-stone wall. Past the tin house the wall turns downhill.
  const DROP = 2
  const [bendX, edgeZ, slope] = [-4.1, -4.4, 0.6]
  const edge = (x: number) => edgeZ - Math.max(0, bendX - x) * slope
  const above = (p: Vec) => p[2] - edge(p[0])
  const lower = (p: Vec): Vec => [p[0], p[1] - DROP, p[2]]
  const crossing = (a: Vec, b: Vec): Vec => {
    const t = above(a) / (above(a) - above(b))
    return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t) as Vec
  }

  const [cx, cz, rings, spokes] = [1.6, -0.9, 19, 64]
  const wobble = Array.from({ length: spokes }, () => rand(0.96, 1.03))
  const jitter = Array.from({ length: (rings + 1) * spokes }, () => [rand(-0.16, 0.16), rand(-0.05, 0.05), rand(-0.16, 0.16)])
  const ground = (ring: number, spoke: number): Vec => {
    const i = spoke % spokes
    const a = (i / spokes) * Math.PI * 2
    const t = ring / rings
    const j = ring ? jitter[ring * spokes + i] : [0, 0, 0]
    // The rings start under the red house, so their centre never shows
    const x = cx + 8 * (1 - t) + Math.cos(a) * 16.6 * t * wobble[i] + j[0]
    const z = cz + Math.sin(a) * 9.2 * t * wobble[i] + j[2]
    return [x, height(x, z) + j[1], z]
  }
  /** Cut a face along the terrace edge and drop the part below it. */
  const terraced = (face: Vec[], color: number) => {
    for (const side of [1, -1]) {
      const part: Vec[] = []
      face.forEach((p, i) => {
        const next = face[(i + 1) % face.length]
        if (above(p) * side >= 0) part.push(p)
        if (above(p) * above(next) < 0) part.push(crossing(p, next))
      })
      const placed = side > 0 ? part : part.map(lower)
      for (let i = 1; i < placed.length - 1; i++) tri(placed[0], placed[i], placed[i + 1], color, 0.03)
    }
  }
  for (let ring = 0; ring < rings; ring++) {
    for (let spoke = 0; spoke < spokes; spoke++) {
      const [a, b, c, d] = [ground(ring, spoke), ground(ring, spoke + 1), ground(ring + 1, spoke + 1), ground(ring + 1, spoke)]
      for (const face of [[a, b, c], [a, c, d]]) {
        const x = (face[0][0] + face[1][0] + face[2][0]) / 3
        const z = (face[0][2] + face[1][2] + face[2][2]) / 3
        const yard = (z > edge(x) && z < 4.9 && x > -11 && x < 15.6) || (z < edge(x) && z > -8.9 && x > -4.8 && x < 12.4)
        terraced(face, yard ? pick([0xd2ad80, 0xcca678, 0xd8b58a]) : pick([0xa9a058, 0x9c9a54, 0xb9a864, 0xc4a970]))
      }
    }
  }
  const ends: Vec[] = []
  for (let spoke = 0; spoke < spokes; spoke++) {
    const [a, b] = [ground(rings, spoke), ground(rings, spoke + 1)]
    const cut = above(a) * above(b) < 0 ? crossing(a, b) : null
    if (cut) ends.push(cut)
    const sag = (i: number, depth: number) => jitter[(i % spokes) + spokes * depth][0] * 2
    const rim = (p: Vec, depth: number, drop: number): Vec => {
      const k = 1 - depth * 0.08
      return [cx + (p[0] - cx) * k, -DROP - 0.3 + Math.min(1, Math.max(0, above(p) / 6)) - depth * 0.75 + drop, cz + (p[2] - cz) * k]
    }
    const colors = [0xb0764c, 0x96643f, 0x7c5338]
    for (const [p, q] of cut ? [[a, cut], [cut, b]] : [[a, b]]) {
      const down = above(p) + above(q) < 0
      quad(down ? lower(p) : p, down ? lower(q) : q, rim(q, 0, 0), rim(p, 0, 0), colors[0], 0.08)
    }
    for (let depth = 0; depth < 2; depth++)
      quad(rim(a, depth, depth && sag(spoke, depth)), rim(b, depth, depth && sag(spoke + 1, depth)), rim(b, depth + 1, sag(spoke + 1, depth + 1)), rim(a, depth + 1, sag(spoke, depth + 1)), colors[depth + 1], 0.08)
  }
  // The dry-stone wall along the edge, in two runs that meet at the bend
  ends.sort((p, q) => p[0] - q[0])
  const [near, far] = [ends[0], ends[ends.length - 1]]
  const wall = (length: number) => {
    quad([0, -DROP - 0.1, 0], [length, -DROP - 0.1, 0], [length, 0.03, 0], [0, 0.03, 0], 0x96643f)
    stones(0, length - 0.1, -DROP, 0.04, 0.04, 0.25)
  }
  at(far[0], 0, edgeZ, Math.PI, () => wall(far[0] - bendX))
  at(bendX, 0, edgeZ, Math.PI - Math.atan(slope), () => wall(Math.hypot(bendX - near[0], edgeZ - near[2])))

  // ── The thatched red house ────────────────────────────────────────────────
  at(9.2, 0, -0.55, -Math.PI / 2, () => {
  // Plinth, side walls and the wall behind the veranda
  box(-3.1, 0, -5, 3.1, 0.42, 3.05, RED)
  box(-3, 0.4, -4.9, 3, 2.75, 1.3, RED)
  quad([-2.4, 0.42, 1.32], [2.4, 0.42, 1.32], [2.4, 2.9, 1.32], [-2.4, 2.9, 1.32], RED_DARK)
  quad([-2.4, 0.44, 1.3], [2.4, 0.44, 1.3], [2.4, 0.44, 2.95], [-2.4, 0.44, 2.95], 0xb58a66)
  for (const side of [-1, 1]) {
    const [inner, outer] = [side * 2.35, side * 3.02]
    box(Math.min(inner, outer), 0.4, 1.2, Math.max(inner, outer), 3.0, 2.15, 0xc06a44)
    box(Math.min(inner, outer), 0.4, 2.1, Math.max(inner, outer) + (side > 0 ? 0.06 : 0), 1.05, 3.1, 0xc46d46)
  }

  // The cracked gable at each end, with its little air holes
  for (const z of [1.5, -4.95]) {
    const steps = 9
    const top = (x: number) => 2.7 + 2.6 * (1 - Math.abs(x / 3.5) ** 1.18)
    for (let i = 0; i < steps; i++) {
      const [x0, x1] = [-3 + (6 * i) / steps, -3 + (6 * (i + 1)) / steps]
      for (let row = 0; row < 3; row++) {
        const y = (x: number, r: number) => 2.7 + (top(x) - 2.7) * (r / 3)
        const bump = z + rand(-0.03, 0.03)
        quad([x0, y(x0, row), z], [x1, y(x1, row), z], [x1, y(x1, row + 1), bump], [x0, y(x0, row + 1), bump], pick([MUD, 0xc08a60, 0xd09d70]), 0.05)
      }
    }
    const face = z > 0 ? 0.05 : -0.05
    for (const [x, y] of [[-0.85, 4.12], [-0.5, 4.36], [-1.35, 3.95], [0.85, 4.36], [1.25, 4.14], [1.65, 3.95]])
      box(x - 0.08, y - 0.08, z - 0.02, x + 0.08, y + 0.08, z + face, 0x33241c)
  }

  thatch(gable(3.95, 2.95, 5.9), -5.6, 2.15, 11)
  // The lower thatch over the veranda and the matching one behind
  const skirt = (z0: number, z1: number, y0: number, y1: number) => {
    const flat: [number, number][] = Array.from({ length: 10 }, (_, i) => [-4.15 + (8.3 * i) / 9, 0])
    const cols = flat.map(([x], i) => {
      const edge = i === 0 || i === flat.length - 1 ? 0.12 : 0
      return [0, 1 / 3, 2 / 3, 1].map((t): Vec => [x + rand(-0.07, 0.07), y0 + (y1 - y0) * t - edge + rand(-0.05, 0.05), z0 + (z1 - z0) * t + rand(-0.05, 0.05)])
    })
    const under = (p: Vec): Vec => [p[0], p[1] - 0.26, p[2] - Math.sign(z1 - z0) * 0.05]
    for (let i = 0; i < cols.length - 1; i++) {
      for (let j = 0; j < 3; j++) {
        const [a, b, c, d] = [cols[i][j], cols[i + 1][j], cols[i + 1][j + 1], cols[i][j + 1]]
        tri(a, b, c, pick(THATCH), 0.06)
        tri(a, c, d, pick(THATCH), 0.06)
        quad(under(a), under(b), under(c), under(d), 0x5b4032)
      }
      const [a, b] = [cols[i][3], cols[i + 1][3]]
      quad(a, b, under(b), under(a), 0x85745f)
      for (let k = 0; k < 5; k++) {
        const p = (t: number, drop: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - drop, a[2]]
        tri(p(k / 5, 0.2), p((k + 1) / 5, 0.2), p((k + rand(0.2, 0.8)) / 5, rand(0.32, 0.46)), 0x6d4f3b, 0.15)
      }
    }
    for (const col of [cols[0], cols[cols.length - 1]]) for (let j = 0; j < 3; j++) quad(col[j], col[j + 1], under(col[j + 1]), under(col[j]), 0x7a6853)
  }
  skirt(1.35, 3.85, 3.66, 2.86)
  skirt(-4.85, -6.5, 3.5, 2.85)
  // The slatted wood store under the back thatch
  for (let i = 0; i < 6; i++) pole([-2.9, 0.25 + i * 0.24, -6.1], [0.6, 0.25 + i * 0.24 + rand(-0.04, 0.04), -6.1], 0.06, BAMBOO)
  for (const x of [-2.9, -1.1, 0.6, 3.4]) pole([x, 0, -6.15], [x, 2.75, -6.15], 0.08, WOOD)

  // Poles tied along the roof, sticking out past the thatch
  for (const z of [2.2, -5.65]) {
    for (const x of [-0.2, 0.22]) pole([x, 5.55, z - 0.5], [x * 2.2, 6.12, z + 0.18], 0.045, WOOD_DARK)
    for (const [x, y] of [[-1.7, 4.62], [1.7, 4.62], [-2.9, 3.62], [2.9, 3.62]]) pole([x, y, z - 0.4], [x * 1.03, y + 0.16, z + 0.2], 0.045, WOOD_DARK)
  }
  pole([-3.9, 3.62, 1.72], [3.9, 3.64, 1.72], 0.03, 0xb9b3a4, 0.03, 4)

  // Veranda posts, each in a small mud foot
  const post = (x: number, z: number, y: number, top: number, lean = 0) => {
    pole([x, y, z], [x + lean, top, z], 0.1, WOOD, 0.085, 6)
    if (y > 0.3) pole([x, y, z], [x, y + 0.2, z], 0.24, RED, 0.12, 6)
  }
  post(-3.72, 3.3, 0, 2.8, 0.12)
  post(-0.62, 2.1, 0.42, 3.05)
  post(-0.12, 2.98, 0.42, 2.85, -0.1)
  post(1.62, 2.1, 0.42, 3.05)
  post(3.72, 3.3, 0, 2.8)
  box(-2.4, 2.72, 2, 2.4, 2.88, 2.16, WOOD_DARK)
  for (let x = -2.2; x < 2.3; x += 0.3) box(x, 2.88, 1.4, x + 0.1, 2.96, 2.4, WOOD_DARK)

  // Door, bed, clothes, sack, slippers, and what hangs on the wall
  box(0.72, 0.44, 1.3, 1.62, 2.12, 1.38, 0x231c1c)
  box(0.8, 0.46, 1.32, 1.54, 2.04, 1.41, 0x243247)
  box(-2.15, 0.82, 1.45, 0.42, 0.94, 2.1, 0x6d4f3a)
  for (const x of [-2.08, 0.28]) for (const z of [1.5, 1.98]) box(x, 0.44, z, x + 0.09, 0.84, z + 0.09, 0x5b4030)
  box(-1.95, 0.94, 1.5, -0.9, 1.0, 2.02, 0x544a4a)
  cloth(1.5, 2.32, 2.3, 0.3, 1.05, 0xc9a67a)
  cloth(1.9, 2.4, 2.24, 0.24, 0.95, 0x56718a)
  cloth(2.12, 2.42, 2.1, 0.22, 0.8, 0x3b4a5c)
  cloth(3.3, 2.4, 2.6, 0.3, 0.7, 0x4b6480)
  cloth(3.62, 2.4, 2.3, 0.26, 0.6, 0xb05a4e)
  blob([2.0, 0.78, 1.85], [0.36, 0.4, 0.3], 0xd8d8d4, 0.16)
  box(-1.5, 1.85, 1.32, -1.18, 2.1, 1.36, 0xb9c1ae)
  box(-1.05, 1.75, 1.32, -0.82, 2.12, 1.36, 0xe3ded0)
  box(0.38, 1.72, 1.32, 0.54, 1.88, 1.37, 0xe9e2d3)
  for (const x of [-0.95, -0.72]) blob([x, 0.06, 3.5], [0.09, 0.07, 0.17], 0x7c5a96, 0.05, 0)
  basket(-2.72, 1.05, 2.6, 0.24, 0.42)

  // Water tap and trough, with the green bottle, the blue mug and the stepping stones
  at(-2.85, 0, 4.2, 0, () => {
    box(-0.9, 0, -0.55, 0.9, 0.42, 0.55, 0xa89880)
    box(-0.72, 0.42, -0.38, 0.72, 0.45, 0.38, 0x54616a)
    pole([0.78, 0.42, 0.3], [0.78, 0.82, 0.3], 0.09, 0x5fae78, 0.06, 6)
    pole([-0.6, 0.43, 0.46], [-0.6, 0.66, 0.46], 0.1, 0x2d62c4, 0.1, 6)
  })
  for (const [x, z, w] of [[-1.55, 4.35, 0.55], [-1.0, 4.75, 0.7], [-1.75, 5.05, 0.65], [-1.1, 5.4, 0.55], [-1.7, 5.75, 0.6]])
    at(x, 0, z, rand(-0.4, 0.4), () => box(-w / 2, 0, -0.18, w / 2, 0.08, 0.2, pick([0xb6a084, 0xa8947c, 0xc0aa8a])))

  })

  // ── The cream house with the tin roof ─────────────────────────────────────
  at(-0.4, 0, -5, -Math.PI / 2, () => {
    const [w, l] = [1.75, 3.7]
    // It stands on the terrace edge, so the far side has a floor below the yard
    box(-w, -DROP - 0.1, -l, w, 2.75, l, CREAM)
    box(w - 0.1, 0.3, -l, w + 0.03, 1.02, l, 0xba6e46)
    for (const z of [-l, l]) tri([-w, 2.74, z], [w, 2.74, z], [0, 3.95, z], CREAM)
    box(w - 0.1, 0, -l, w + 0.75, 0.32, l, 0xc79560)
    box(w + 0.75, 0, -0.5, w + 1.05, 0.18, 0.6, 0xb98a5e)
    // Corrugated tin
    const waves = 52
    for (const side of [-1, 1]) {
      for (let i = 0; i < waves; i++) {
        const z = (k: number) => -l - 0.55 + ((l * 2 + 1.1) * k) / waves
        const lift = (k: number) => (k % 2 ? 0.05 : 0)
        quad([0, 4.12 + lift(i), z(i)], [0, 4.12 + lift(i + 1), z(i + 1)], [side * 2.6, 2.5 + lift(i + 1), z(i + 1)], [side * 2.6, 2.5 + lift(i), z(i)], 0x9caa98, 0.03)
      }
      pole([side * 2.45, 2.52, -l - 0.5], [side * 2.45, 2.52, l + 0.5], 0.05, BAMBOO)
      for (let z = -l + 0.35; z < l; z += 0.9) box(side > 0 ? w : -2.4, 2.38, z, side > 0 ? 2.4 : -w, 2.5, z + 0.12, 0x7a4c36)
      for (const z of [-l - 0.5, l + 0.5]) pole([0, 4.02, z], [side * 2.55, 2.45, z], 0.06, 0x7a4334, 0.06, 4)
    }
    pole([0, 4.16, -l - 0.56], [0, 4.16, l + 0.56], 0.08, 0x8b9988, 0.08, 6)
    // Yard side: door, meter box and pumpkins along the ledge
    box(w - 0.02, 0.32, -0.42, w + 0.06, 2.1, 0.5, 0x54463a)
    box(w, 0.34, -0.32, w + 0.09, 2.0, 0.4, 0x231f20)
    box(w, 1.75, -2.1, w + 0.12, 2.2, -1.75, 0xd8dbd6)
    box(w + 0.1, 1.82, -2.04, w + 0.15, 2.12, -1.81, 0x4e5656)
    pumpkin(w + 0.42, 0.32, -1.1, 0.24)
    pumpkin(w + 0.4, 0.32, -1.65, 0.3)
    pumpkin(w + 0.45, 0.32, -2.3, 0.18)
    pumpkin(w + 0.4, 0.32, -2.85, 0.28)
    // The end by the red house: orange wall and a low black door on the lower level
    box(-0.7, -DROP, -l - 0.03, w, 0.35, -l + 0.1, 0xba6e46)
    box(-1.62, -DROP, -l - 0.07, -0.7, -0.02, -l + 0.1, 0x5c4e42)
    box(-1.53, -DROP + 0.04, -l - 0.1, -0.8, -0.12, -l, 0x262324)
    blob([-0.72, -0.12, -l - 0.14], [0.09, 0.08, 0.06], 0xf0981e, 0.1, 0)
    box(-w, -DROP, -l - 0.03, -1.6, -DROP + 0.5, -l + 0.1, 0xba6e46)
    // Downhill side: two blue windows behind a bamboo balcony
    for (const z of [-1.5, 1.3]) {
      box(-w - 0.05, 0.45, z - 0.36, -w + 0.1, 1.65, z + 0.36, 0x7f8a92)
      box(-w - 0.08, 0.52, z - 0.28, -w, 1.58, z + 0.28, 0x3f4c58)
    }
    const out = -w - 0.95
    for (let x = out; x < -w; x += 0.16) pole([x, 0.1, -l + 0.35], [x, 0.1, l - 0.2], 0.075, pick([0x9a8468, 0x877159, 0xa8916f]))
    for (const z of [-l + 0.75, 0.5, l - 0.45]) {
      pole([out - 0.06, -DROP, z], [out, 1.95, z + 0.08], 0.095, WOOD, 0.07, 6)
      pole([-w, 0, z], [out - 0.2, 0, z], 0.07, WOOD_DARK)
    }
    for (let i = 0; i < 5; i++) box(out - 0.12, 0.34 + i * 0.27, -l + 0.4, out - 0.06, 0.46 + i * 0.27, l - 0.15, pick([0xb3a78f, 0xa1937b]))
    pole([out, 1.92, -l + 0.2], [out, 1.92, l - 0.2], 0.05, BAMBOO)
    // Under it: split firewood, a mud ledge, baskets and the washing
    box(-w - 0.45, -DROP, -l + 1.3, -w, -DROP + 0.4, l, 0xc48a5c)
    for (let row = 0; row < 11; row++)
      for (let i = 0; i < 5; i++) {
        const [y, z] = [-DROP + 0.08 + row * 0.15, -l + 0.2 + i * 0.2 + rand(-0.05, 0.05)]
        pole([-w + 0.02, y, z], [-w - rand(0.7, 0.95), y + rand(-0.08, 0.08), z + rand(-0.12, 0.12)], 0.085, pick([0xa08a70, 0x8b7660, 0xb49a78]), 0.06, 4)
      }
    basket(-w - 0.55, -DROP + 0.4, -0.75, 0.36, 0.65)
    basket(-w - 0.35, -DROP + 0.4, 0.15, 0.32, 0.55)
    quad([out - 0.1, -0.12, -0.6], [out - 0.1, -0.12, 0], [out - 0.18, -1.05, 0.02], [out - 0.14, -1.0, -0.62], 0xe9e4e0)
    quad([out - 0.1, -0.12, 0], [out - 0.1, -0.12, 0.35], [out - 0.16, -0.85, 0.3], [out - 0.18, -0.7, 0.02], 0xe6cf62)
    // Ash and a hearth stone out in the open
    blob([-w - 2.1, -DROP + 0.02, 1.9], [0.75, 0.07, 1], 0xb9b4b0, 0.15, 1, 0.03)
    box(-w - 2.2, -DROP, 1.7, -w - 1.85, -DROP + 0.28, 2.1, 0x5d5047)
    for (const x of [-1.05, 0, 1.05]) pole([x, 2.72, -l + 0.1], [x, 2.72, -l - 0.45], 0.06, 0xb7a57f)
  })
  // Mud steps from the lower terrace up to the yard, between the two houses
  for (let i = 0; i < 7; i++) box(3.35, -DROP - 0.1, edgeZ - 0.2 * (i + 1), 4.4, -0.02 - i * 0.28, edgeZ - 0.2 * i, 0xbf875a)
  // Loose stones at the foot of the wall
  for (let i = 0; i < 16; i++) {
    const [x, z] = [rand(4.5, 6.4), rand(-5.5, -4.75)]
    at(x, -DROP, z, rand(0, 3), () => box(-0.2, 0, -0.13, 0.2, rand(0.1, 0.3), 0.13, pick(STONE), 0.1))
  }
  // The power line across to the red house
  for (const [a, b] of [[[1.5, 2.55, -2.5], [5.6, 3.2, -1.6]], [[5.6, 3.2, -1.6], [7.1, 3.75, 0.1]]] as [Vec, Vec][]) pole(a, b, 0.018, 0x37312e, 0.018, 3)

  // ── The corn rack ─────────────────────────────────────────────────────────
  at(7.5, -DROP + 0.35, -6.35, Math.PI, () => {
    const [left, foot] = [-4.45, -0.35]
    for (let i = 0; i < 5; i++) {
      const x = left + (i * (1.15 - left)) / 4
      for (const z of [-0.6, 0.6]) pole([x, foot, z], [x + rand(-0.05, 0.05), 1.55, z], 0.1, WOOD, 0.08, 6)
      pole([x, 1.5, -0.15], [x + 0.06, 4.05 + rand(-0.1, 0.25), -0.15], 0.085, 0x5f564f, 0.07, 6)
    }
    for (const z of [-0.72, 0, 0.72]) pole([left - 0.35, 1.55, z], [1.5, 1.55, z], 0.07, BAMBOO)
    for (const z of [-0.3, 0]) pole([left - 0.4, 3.7, z], [1.7, 3.95, z], 0.05, BAMBOO)
    // Long bamboo props
    pole([0.9, 3.5, 0.35], [-1.3, foot, 2.1], 0.08, 0xc0ab84)
    pole([left + 0.2, 2.6, 0.3], [left - 1, foot, 1], 0.06, 0xa79c86)
    box(left, 1.65, -0.45, 1.15, 3.2, 0.28, 0xb08d5a)
    const cob = (x: number, y: number, z: number, dx: number, dz: number) => {
      const [r, l] = [0.095, 0.24]
      const side: Vec[] = [[-dz * r, 0, dx * r], [0, r, 0], [dz * r, 0, -dx * r], [0, -r, 0]]
      const color = pick(CORN)
      for (let i = 0; i < 4; i++) {
        const [a, b] = [side[i], side[(i + 1) % 4]].map((s): Vec => [x + s[0], y + s[1], z + s[2]])
        tri(a, b, [x + dx * l, y - 0.06, z + dz * l], color, 0.08)
        tri(a, b, [x - dx * l * 0.6, y + 0.02, z - dz * l * 0.6], color, 0.08)
      }
    }
    for (let row = 0; row < 11; row++) {
      const y = 1.72 + row * 0.145
      const inset = row > 8 ? (row - 8) * 0.16 : 0
      for (let x = left + inset; x <= 1.16 - inset; x += 0.18) cob(x + (row % 2) * 0.08, y, 0.36 - inset * 0.8, rand(-0.2, 0.2), 1)
      for (let z = -0.4; z <= 0.3; z += 0.18) for (const side of [-1, 1]) cob(side > 0 ? 1.22 - inset : left - 0.07 + inset, y, z, side, rand(-0.2, 0.2))
      for (let x = left + inset; x <= 1.1 - inset; x += 0.27) cob(x, y, -0.5 + inset * 0.5, rand(-0.2, 0.2), -1)
    }
    for (let x = left + 0.35; x < 0.9; x += 0.2) cob(x, 3.36, 0, rand(-0.5, 0.5), 1)
    // Bunches tied over the post tops
    for (const i of [1, 2]) {
      const x = left + 0.05 + (i * (1.15 - left)) / 4
      for (let k = 0; k < 6; k++) pole([x, 4.3, -0.15], [x + Math.cos(k * 1.05) * 0.24, 3.85, -0.15 + Math.sin(k * 1.05) * 0.24], 0.03, pick(CORN), 0.09, 4)
    }
    pumpkin(1.42, 1.6, 0.5, 0.26)
    pumpkin(1.5, 1.6, 0.02, 0.24)
    // Tomato vine hanging off the corner
    for (let i = 0; i < 7; i++) blob([1.4 + rand(-0.16, 0.16), 1.5 - i * 0.17, 0.82 + rand(-0.1, 0.1)], [0.2, 0.15, 0.16], pick([0x7c8a5c, 0x66794a]), 0.3, 0, 0.12)
    for (let i = 0; i < 9; i++) blob([1.4 + rand(-0.22, 0.22), 1.45 - i * 0.12, 0.98], [0.05, 0.05, 0.05], pick([0x9db14c, 0xd9822f, 0xb8b84e]), 0, 0)
    // Bamboo fence behind, then the old crate, spare poles, marigolds and pumpkins
    for (let i = 0; i < 4; i++) pole([left - 1, foot + 0.2 + i * 0.2, -0.95], [0.7, foot + 0.22 + i * 0.2, -0.95], 0.05, 0x7d6650)
    stones(-3.4, -2, foot, foot + 0.25, 1.95, 0.25)
    box(-3.35, foot + 0.2, 1.2, -2.05, foot + 0.82, 1.95, 0x7a5a42)
    quad([-3.05, foot + 0.86, 1.15], [-2.0, foot + 0.88, 1.15], [-1.95, foot + 0.86, 1.8], [-2.9, foot + 0.9, 1.85], 0x9ccba4)
    quad([-2.9, foot + 0.9, 1.85], [-1.95, foot + 0.86, 1.8], [-2.0, foot + 0.62, 2.02], [-2.85, foot + 0.55, 2.02], 0x86bd92)
    quad([-3.4, foot + 0.85, 1.4], [-3.0, foot + 0.86, 1.95], [-3.1, foot + 0.35, 2.02], [-3.5, foot + 0.25, 1.9], 0x5f6e6a)
    for (let i = 0; i < 5; i++) pole([-4.1 + i * 0.13, foot, 1.8 - i * 0.12], [-4.9 + i * 0.1, foot + 1.9, 1.1 - i * 0.1], 0.07, pick([0x9a8d7a, 0x857462]))
    for (let i = 0; i < 5; i++) blob([-1.5 + rand(-0.2, 0.2), foot + rand(0.15, 0.4), 1.45 + rand(-0.15, 0.15)], [0.22, 0.17, 0.2], 0x5f8f45, 0.3, 0)
    for (let i = 0; i < 5; i++) blob([-1.5 + rand(-0.3, 0.3), foot + rand(0.5, 0.62), 1.55 + rand(-0.15, 0.15)], [0.05, 0.05, 0.05], 0xf2a41c, 0, 0)
    pumpkin(0.6, foot, 1.9, 0.27)
    pumpkin(1.1, foot, 1.7, 0.25)
    pumpkin(1.05, foot, 2.2, 0.3)
  })

  // ── The cow shed, with hay in the loft ────────────────────────────────────
  at(-6.75, 0, 1.66, 2.164, () => {
    box(-2, 0, -3.8, 0.85, 2, 0.85, 0xb08560)
    stones(-2.02, 0.88, 0, 2, 0.88, 0.22)
    box(-2.05, 1.95, 0.35, -1.4, 2.75, 1.0, MUD)
    box(-2, 1.96, -3.8, 2.4, 2.06, 0.85, WOOD_DARK)
    blob([-0.4, 2.35, -0.7], [1.5, 0.75, 1.1], 0xa08a52, 0.18, 1, 0.14)
    blob([0.6, 2.25, -2.5], [1.5, 0.7, 1.2], 0x92794a, 0.18, 1, 0.14)
    thatch(gable(3.15, 2.45, 4.6), -4.5, 1.55, 9, 0.28)
    // Roof frame: posts, rafters and the poles poking through
    pole([0.4, 2, 0.95], [0.4, 4.05, 0.95], 0.1, WOOD, 0.09, 6)
    pole([2.35, 0, 0.9], [2.35, 2.75, 0.9], 0.12, WOOD, 0.1, 6)
    for (const z of [-1.5, -3.7]) pole([2.35, 0, z], [2.35, 2.75, z], 0.1, WOOD, 0.1, 6)
    for (const side of [-1, 1]) pole([0, 4.25, 1.2], [side * 2.95, 2.3, 1.2], 0.075, 0x9b8058)
    pole([-2.7, 2.42, 1.15], [2.8, 2.42, 1.15], 0.05, BAMBOO)
    for (const [x, y] of [[0, 4.6], [-1.3, 3.78], [1.3, 3.78], [2.3, 3.0], [-2.3, 3.0]]) pole([x, y - 0.12, 1.2], [x * 1.05 + 0.08, y + 0.1, 1.95], 0.05, WOOD_DARK)
    // The tin canopy, drying tray and stacked timber
    quad([0.7, 2.12, 0.5], [3.1, 1.95, 0.5], [3.1, 1.86, 2.1], [0.7, 2.04, 2.1], 0x8d8a80)
    pole([0.95, 0, 1.95], [0.85, 1.98, 1.95], 0.1, WOOD, 0.08, 6)
    pole([2.9, 0, 1.9], [2.9, 1.9, 1.9], 0.12, WOOD, 0.1, 6)
    for (let i = 0; i < 6; i++) box(1.1, 2.08 + Math.floor(i / 3) * 0.15, 0.55 + (i % 3) * 0.17, 2.1, 2.21 + Math.floor(i / 3) * 0.15, 0.69 + (i % 3) * 0.17, 0xc79f68)
    // Yellow drum with a red lid, a cut pumpkin, a hanging cloth and basket
    pole([-0.95, 2, 0.7], [-0.95, 2.42, 0.7], 0.22, 0xd9b83c, 0.22, 8)
    pole([-0.95, 2.42, 0.7], [-0.95, 2.48, 0.7], 0.2, 0xc23b2e, 0.2, 8)
    blob([-1.28, 2.14, 0.85], [0.17, 0.15, 0.15], 0xe2662a, 0.08, 0)
    cloth(0.5, 3.3, 1.0, 0.22, 0.85, 0x8c7568)
    basket(1.35, 2.75, 0.9, 0.26, 0.35)
    // Stone feed box, dokos and cut branches
    box(-0.35, 0, 1.15, 1.0, 0.72, 2.0, 0xb99a70)
    at(0.3, 0.72, 1.55, 0.1, () => box(-0.85, 0, -0.55, 0.85, 0.1, 0.55, 0xa79780))
    basket(-1.3, 0, 1.5, 0.36, 0.72)
    basket(-2.45, 0, 1.3, 0.38, 0.75)
    for (let i = 0; i < 9; i++) pole([rand(-1.6, -0.4), 0.06, rand(2.1, 2.7)], [rand(0.2, 1.8), 0.1, rand(2.1, 2.8)], 0.025, 0x8f7a58, 0.015, 3)
    for (let i = 0; i < 6; i++) blob([rand(-0.5, 1.6), 0.1, rand(2.1, 2.8)], [0.16, 0.05, 0.12], 0x7f9a4a, 0.2, 0)
    // The cow
    at(2.05, 0, 0.25, 1.75, () => {
      const black = 0x2b2627
      blob([0, 0.98, 0], [0.36, 0.38, 0.78], black, 0.06)
      blob([0, 1.18, 0.92], [0.16, 0.19, 0.32], black, 0.05)
      blob([0, 1.12, 1.24], [0.1, 0.1, 0.1], 0x5b5150, 0.05, 0)
      for (const x of [-0.24, 0.24]) {
        for (const z of [-0.52, 0.45]) pole([x, 0, z], [x, 0.8, z], 0.06, black, 0.1)
        blob([x, 1.3, 0.8], [0.13, 0.07, 0.05], 0x8c6a55, 0.05, 0)
      }
      pole([0, 1.2, -0.76], [0, 0.5, -0.88], 0.04, black, 0.03, 4)
    })
  })

  // ── The dog, asleep in the sun, and a chick ───────────────────────────────
  at(1.6, 0, 1.3, 0.35, () => {
    const coat = 0x3a2f2c
    blob([0, 0.15, 0], [0.5, 0.17, 0.25], coat, 0.06)
    blob([0.55, 0.12, 0.14], [0.2, 0.12, 0.14], coat, 0.05)
    blob([0.72, 0.09, 0.22], [0.1, 0.07, 0.08], 0x5d4c44, 0.05, 0)
    tri([0.5, 0.2, 0.02], [0.62, 0.22, 0.06], [0.52, 0.32, -0.06], coat)
    for (const [x, z] of [[-0.42, 0.3], [-0.3, 0.42], [0.22, 0.4], [0.34, 0.34]]) pole([x, 0.08, 0.1], [x - 0.2, 0.05, z + 0.24], 0.06, coat, 0.045, 4)
    for (const [x, z] of [[-0.64, 0.56], [-0.52, 0.68], [0, 0.66]]) blob([x, 0.05, z], [0.07, 0.05, 0.08], 0xd9c7ae, 0.05, 0)
    pole([-0.46, 0.12, -0.05], [-0.85, 0.05, 0.1], 0.05, coat, 0.02, 4)
  })
  for (const [x, z] of [[-1.6, 2.2], [-1.1, 2.7]]) {
    blob([x, 0.13, z], [0.12, 0.1, 0.08], 0xd8a868, 0.05, 0)
    blob([x + 0.1, 0.24, z], [0.05, 0.06, 0.05], 0xe0b87c, 0.05, 0)
  }

  // ── Green things ──────────────────────────────────────────────────────────
  const level = (x: number, z: number) => height(x, z) - (z < edge(x) ? DROP : 0)
  for (const [x, z, h] of [[16.3, 1.4, 1.9], [16.4, -1, 2.3], [15.6, -3.2, 2.2], [14.2, -6.1, 2.4], [13.3, -5.2, 2.2], [13.2, -7.2, 2], [-12.6, 1.4, 1.9], [-12.8, 3.6, 2.2], [-11.4, 5.6, 1.7], [-12.4, -1, 2]]) banana(x, level(x, z), z, h)
  for (const [x, z, h] of [[14.6, -5.4, 4.6], [-12, -3.6, 4.4], [-7, -8, 3.4]]) tree(x, level(x, z), z, h)
  for (let i = 0; i < 130; i++) {
    const a = rand(0, Math.PI * 2)
    const x = cx + Math.cos(a) * rand(13, 15.6)
    const z = cz + Math.sin(a) * rand(6.6, 8.5)
    if (z < 5.2 && z > edge(x) && x > -11 && x < 15.4) continue
    const y = level(x, z)
    for (let k = 0; k < 3; k++) {
      const [dx, dz] = [rand(-0.16, 0.16), rand(-0.16, 0.16)]
      tri([x + dx - 0.06, y, z + dz], [x + dx + 0.06, y, z + dz], [x + dx * 2, y + rand(0.25, 0.55), z + dz * 2], pick([0xc2b26a, 0x9aa050, 0xb0a45a]), 0.1)
    }
    if (i % 7 === 0) blob([x, y + 0.35, z], [0.09, 0.08, 0.09], 0xb7a4cf, 0.1, 0)
  }

  return new Float32Array(mesh.data)
}
