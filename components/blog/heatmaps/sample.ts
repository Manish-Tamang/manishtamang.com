import type { Contribution } from "@/lib/services/github"

const DAY = 24 * 60 * 60 * 1000

// Made-up but believable activity for the previews: busier on weekdays, the same every build.
export function sampleDays(seed = 1, length = 371): Contribution[] {
  let state = seed
  const random = () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  const now = Date.now()
  return Array.from({ length }, (_, i) => {
    const day = new Date(now - (length - 1 - i) * DAY)
    const weekend = day.getDay() === 0 || day.getDay() === 6
    const roll = random() * (weekend ? 0.7 : 1)
    const level = roll < 0.35 ? 0 : roll < 0.6 ? 1 : roll < 0.8 ? 2 : roll < 0.92 ? 3 : 4
    const count = level === 0 ? 0 : level * 2 - (random() < 0.5 ? 1 : 0)
    return { date: day.toISOString().slice(0, 10), count, level }
  })
}

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

export const COLOURS = {
  github: "34, 197, 94",
  daily: "206, 61, 243",
  wakatime: "59, 130, 246",
}
