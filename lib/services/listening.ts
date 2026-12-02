import type { Contribution } from "@/lib/services/github"
import { statsfm, TIME_ZONE } from "@/lib/services/statsfm"
import { supabase } from "@/lib/services/supabase"

const DAY = 24 * 60 * 60 * 1000
const TZ_OFFSET = (5 * 60 + 45) * 60 * 1000
const HISTORY_DAYS = 53 * 7
const WINDOW_DAYS = 14
const SYNC_BUDGET = 2000

interface Row {
  date: string
  plays: number
}

const dateOf = (ms: number) => new Date(ms + TZ_OFFSET).toISOString().slice(0, 10)
const startOf = (date: string) => Date.parse(`${date}T00:00:00Z`) - TZ_OFFSET
const addDays = (date: string, days: number) => dateOf(startOf(date) + days * DAY)

const countStreams = async (from: number, to: number) => {
  const data = await statsfm("streams/stats/per-day", { after: from, before: to, timeZone: TIME_ZONE })
  const days: Record<string, { count: number }> = data.items?.days ?? {}
  return new Map(Object.entries(days).map(([start, day]) => [dateOf(Date.parse(start)), day.count]))
}

const syncWindow = async (from: string, today: string, known: Map<string, number>): Promise<Row[]> => {
  const last = [addDays(from, WINDOW_DAYS - 1), today].sort()[0]
  const counts = await countStreams(startOf(from), startOf(addDays(last, 1)))

  const rows: Row[] = []
  for (let date = from; date <= last; date = addDays(date, 1)) {
    rows.push({ date, plays: Math.max(counts.get(date) ?? 0, known.get(date) ?? 0) })
  }

  await supabase("listening_days?on_conflict=date", {
    method: "POST",
    headers: { prefer: "resolution=merge-duplicates" },
    body: JSON.stringify(rows.map((row) => ({ ...row, updated_at: new Date().toISOString() }))),
  })
  return rows
}

export async function getListeningActivity(): Promise<Contribution[]> {
  const today = dateOf(Date.now())
  const first = addDays(today, -(HISTORY_DAYS - 1))

  const stored: Row[] = (await supabase(`listening_days?select=date,plays&date=gte.${first}&order=date`)) ?? []
  const plays = new Map(stored.map((row) => [row.date, row.plays]))

  let cursor = stored.at(-1)?.date ?? first
  const deadline = Date.now() + SYNC_BUDGET
  try {
    while (cursor <= today && Date.now() < deadline) {
      const rows = await syncWindow(cursor, today, plays)
      for (const row of rows) plays.set(row.date, row.plays)
      cursor = addDays(rows.at(-1)!.date, 1)
    }
  } catch (error) {
    console.error("Failed to sync stats.fm listening days:", error)
  }

  const busy = [...plays.values()].filter(Boolean).sort((a, b) => a - b)
  const cap = busy[Math.floor(busy.length * 0.95)] ?? 1

  const days: Contribution[] = []
  for (let date = first; date <= today; date = addDays(date, 1)) {
    if (date >= cursor && !plays.has(date)) {
      days.push({ date: "", count: 0, level: 0 })
      continue
    }
    const count = plays.get(date) ?? 0
    days.push({ date, count, level: count ? Math.min(4, Math.ceil((count / cap) * 4)) : 0 })
  }
  return days
}
