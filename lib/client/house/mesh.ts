// Small helpers for building flat-shaded, vertex-coloured geometry in code.
export type Vec = [number, number, number]

const rgb = (hex: number): Vec => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255]
const mid = (a: Vec, b: Vec): Vec => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]

export function createMesh(seed = 7) {
  /** x, y, z, normal x, y, z, r, g, b for every vertex */
  const data: number[] = []
  let place = (p: Vec): Vec => p

  /** Seeded, so the house comes out the same every time. */
  const rand = (min = 0, max = 1) => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return min + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (max - min)
  }

  const tri = (a: Vec, b: Vec, c: Vec, color: number, vary = 0.05, shade = rand(-vary, vary)) => {
    const [p, q, r] = [place(a), place(b), place(c)]
    const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]
    const v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]]
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const length = Math.hypot(n[0], n[1], n[2]) || 1
    const tint = rgb(color).map((channel) => Math.min(1, Math.max(0, channel * (1 + shade))))
    for (const point of [p, q, r]) data.push(...point, n[0] / length, n[1] / length, n[2] / length, ...tint)
  }

  const quad = (a: Vec, b: Vec, c: Vec, d: Vec, color: number, vary = 0.05) => {
    const shade = rand(-vary, vary)
    tri(a, b, c, color, vary, shade)
    tri(a, c, d, color, vary, shade)
  }

  /** Run `draw` with everything moved to (x, y, z) and turned around the y axis. */
  const at = (x: number, y: number, z: number, turn: number, draw: () => void) => {
    const outer = place
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
    place = ([px, py, pz]) => outer([x + px * cos + pz * sin, y + py, z - px * sin + pz * cos])
    draw()
    place = outer
  }

  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, color: number, vary = 0.04) => {
    const p = (x: number, y: number, z: number): Vec => [x, y, z]
    quad(p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1), color, vary)
    quad(p(x0, y0, z0), p(x1, y0, z0), p(x1, y1, z0), p(x0, y1, z0), color, vary)
    quad(p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1), p(x0, y1, z0), color, vary)
    quad(p(x1, y0, z0), p(x1, y0, z1), p(x1, y1, z1), p(x1, y1, z0), color, vary)
    quad(p(x0, y1, z0), p(x1, y1, z0), p(x1, y1, z1), p(x0, y1, z1), color, vary)
  }

  /** A pole, or a cone or basket when the two radii differ. */
  const pole = (from: Vec, to: Vec, r0: number, color: number, r1 = r0, sides = 5) => {
    const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
    const l = Math.hypot(d[0], d[1], d[2])
    const w = d.map((value) => value / l)
    const up = Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]
    const s = [w[1] * up[2] - w[2] * up[1], w[2] * up[0] - w[0] * up[2], w[0] * up[1] - w[1] * up[0]]
    const sl = Math.hypot(s[0], s[1], s[2])
    const a = s.map((value) => value / sl)
    const b = [w[1] * a[2] - w[2] * a[1], w[2] * a[0] - w[0] * a[2], w[0] * a[1] - w[1] * a[0]]
    const ring = (c: Vec, r: number, i: number): Vec => {
      const t = (i / sides) * Math.PI * 2
      return [0, 1, 2].map((k) => c[k] + r * (Math.cos(t) * a[k] + Math.sin(t) * b[k])) as Vec
    }
    for (let i = 0; i < sides; i++) {
      quad(ring(from, r0, i), ring(from, r0, i + 1), ring(to, r1, i + 1), ring(to, r1, i), color)
      if (r1 > 0.01) tri(to, ring(to, r1, i), ring(to, r1, i + 1), color)
    }
  }

  /** A lumpy ball: leaves, pumpkins, hay, animals. */
  const blob = (c: Vec, size: Vec, color: number, lumps = 0.12, detail = 1, vary = 0.08) => {
    const t = (1 + Math.sqrt(5)) / 2
    const unit = (p: Vec): Vec => {
      const l = Math.hypot(...p)
      return [p[0] / l, p[1] / l, p[2] / l]
    }
    const v = ([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]] as Vec[]).map(unit)
    let faces = "0b5 051 017 07a 0ab 159 5b4 ba2 a76 718 394 342 326 368 389 495 24b 62a 867 981"
      .split(" ")
      .map((face) => [...face].map((i) => v[parseInt(i, 16)]))
    for (let i = 0; i < detail; i++) {
      faces = faces.flatMap(([p, q, r]) => {
        const [pq, qr, rp] = [unit(mid(p, q)), unit(mid(q, r)), unit(mid(r, p))]
        return [[p, pq, rp], [pq, q, qr], [rp, qr, r], [pq, qr, rp]]
      })
    }
    const seen = new Map<string, Vec>()
    const lump = (p: Vec) => {
      const key = p.map((value) => value.toFixed(3)).join()
      if (!seen.has(key)) {
        const k = 1 + rand(-lumps, lumps)
        seen.set(key, [c[0] + p[0] * size[0] * k, c[1] + p[1] * size[1] * k, c[2] + p[2] * size[2] * k])
      }
      return seen.get(key)!
    }
    for (const [p, q, r] of faces) tri(lump(p), lump(q), lump(r), color, vary)
  }

  return { data, rand, tri, quad, at, box, pole, blob }
}
