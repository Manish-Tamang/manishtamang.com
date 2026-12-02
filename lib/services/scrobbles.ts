import {
  artistNames,
  linkTo,
  statsfm,
  STATSFM_PROFILE,
  STATSFM_USER,
  TIME_ZONE,
  top,
  type Ranked,
  type StatsfmAlbum,
  type StatsfmArtist,
  type StatsfmTrack,
} from "@/lib/services/statsfm"

const DAY = 24 * 60 * 60 * 1000
const WEEK = 7 * DAY
const TZ_OFFSET = (5 * 60 + 45) * 60 * 1000
const TAG_WEEKS = 5
const LIST_LIMIT = 1000

export interface RankedItem {
  name: string
  artist?: string
  plays: number
  imageUrl?: string
  url: string
}

export interface Comparison {
  value: number
  previous: number
}

export interface Fingerprint {
  key: string
  label: string
  description: string
  value: number
  previous: number
}

export interface Decade {
  label: string
  plays: number
  top?: RankedItem
}

export interface TagSeries {
  name: string
  weeks: number[]
}

export interface ScrobbleReport {
  username: string
  profileUrl: string
  start: number
  end: number
  scrobbles: Comparison
  days: { date: number; plays: number; previous: number }[]
  hours: number[]
  artists: Comparison
  albums: Comparison
  tracks: Comparison
  topArtists: RankedItem[]
  topAlbums: RankedItem[]
  topTracks: RankedItem[]
  newArtists: { share: Comparison; top?: RankedItem }
  newAlbums: { share: Comparison; top?: RankedItem }
  newTracks: { share: Comparison; top?: RankedItem }
  fingerprint: Fingerprint[]
  tags: { weekStarts: number[]; series: TagSeries[] }
  decades: { list: Decade[]; dated: number }
  listeningMinutes: Comparison | null
  busiestDay: { date: number; plays: number; previous: number }
}

const dayStart = (ms: number) => Math.floor((ms + TZ_OFFSET) / DAY) * DAY - TZ_OFFSET
const share = (part: number, whole: number) => (whole ? Math.min(100, Math.round((part / whole) * 100)) : 0)

const memo = new Map<string, { value: unknown; expires: number }>()
async function remember<T>(id: string, ttl: number, load: () => Promise<T>): Promise<T> {
  const hit = memo.get(id)
  if (hit && hit.expires > Date.now()) return hit.value as T
  const value = await load()
  memo.set(id, { value, expires: Date.now() + ttl })
  return value
}

interface Totals {
  count: number
  durationMs: number
  cardinality: { tracks: number; artists: number; albums: number }
}

const totals = async (after: number, before: number): Promise<Totals> => {
  const data = await statsfm("streams/stats", { after, before })
  return {
    count: data.items?.count ?? 0,
    durationMs: data.items?.durationMs ?? 0,
    cardinality: { tracks: 0, artists: 0, albums: 0, ...data.items?.cardinality },
  }
}

const perDay = async (after: number, before: number) => {
  const data = await statsfm("streams/stats/per-day", { after, before, timeZone: TIME_ZONE })
  const days: Record<string, { count: number }> = data.items?.days ?? {}
  return new Map(Object.entries(days).map(([date, day]) => [Date.parse(date), day.count]))
}

const hoursOf = async (after: number, before: number) => {
  const data = await statsfm("streams/stats/dates", { after, before, timeZone: TIME_ZONE })
  const hours: Record<string, { count: number }> = data.items?.hours ?? {}
  return Array.from({ length: 24 }, (_, hour) => hours[hour]?.count ?? 0)
}

const genres = async (after: number, before: number) => {
  const data = await statsfm("top/genres", { after, before })
  const items: { streams: number | null; genre: { tag: string } }[] = data.items ?? []
  return new Map(items.map(({ genre, streams }) => [genre.tag, streams ?? 0]))
}

type Kind = "artist" | "album" | "track"

const toRanked = (kind: Kind, { item, streams }: Ranked<StatsfmArtist | StatsfmAlbum | StatsfmTrack>): RankedItem => {
  if (kind === "artist") {
    const artist = item as StatsfmArtist
    return { name: artist.name, plays: streams ?? 0, imageUrl: artist.image ?? undefined, url: linkTo("artist", artist) }
  }
  if (kind === "album") {
    const album = item as StatsfmAlbum
    return {
      name: album.name,
      artist: album.artists?.[0]?.name,
      plays: streams ?? 0,
      imageUrl: album.image ?? undefined,
      url: linkTo("album", album),
    }
  }
  const track = item as StatsfmTrack
  return {
    name: track.name,
    artist: artistNames(track.artists),
    plays: streams ?? 0,
    imageUrl: track.albums[0]?.image ?? undefined,
    url: linkTo("track", track),
  }
}

export const getScrobbleReport = (now = Date.now()) => remember(`report:${dayStart(now)}`, 10 * 60 * 1000, () => buildReport(now))

async function buildReport(now: number): Promise<ScrobbleReport> {
  const end = dayStart(now)
  const start = end - WEEK
  const prevStart = start - WEEK
  const firstTagWeek = end - TAG_WEEKS * WEEK
  const weekStarts = Array.from({ length: TAG_WEEKS }, (_, i) => firstTagWeek + i * WEEK)

  const lists = <K extends Kind>(kind: K) =>
    Promise.all([
      top(kind, { after: start, before: end, limit: LIST_LIMIT }),
      top(kind, { after: prevStart, before: start, limit: LIST_LIMIT }),
      top(kind, { before: prevStart, limit: LIST_LIMIT }),
    ])

  const [week, previous, days, hours, artistLists, albumLists, trackLists, weeklyTags, favourites] = await Promise.all([
    totals(start, end),
    totals(prevStart, start),
    perDay(prevStart, end),
    hoursOf(start, end),
    lists("artist"),
    lists("album"),
    lists("track"),
    Promise.all(weekStarts.map((from) => genres(from, from + WEEK))),
    top("artist", { range: "lifetime", limit: 10 }),
  ])

  const daily = Array.from({ length: 7 }, (_, i) => {
    const date = start + i * DAY
    return { date, plays: days.get(date) ?? 0, previous: days.get(date - WEEK) ?? 0 }
  })
  const busiest = daily.reduce((best, day) => (day.plays > best.plays ? day : best), daily[0])
  const prevBusiest = Math.max(...daily.map((day) => day.previous))

  const fresh = (kind: Kind, [current, prior, older]: Ranked<{ id: number }>[][]) => {
    const complete = older.length < LIST_LIMIT
    const before = new Set(older.map(({ item }) => item.id))
    const isNew = (seen: Set<number>) => (entry: Ranked<{ id: number }>) => complete && !seen.has(entry.item.id)
    const freshNow = current.filter(isNew(new Set([...before, ...prior.map(({ item }) => item.id)])))
    const freshBefore = prior.filter(isNew(before))
    return {
      share: { value: share(freshNow.length, current.length), previous: share(freshBefore.length, prior.length) },
      top: freshNow[0] && toRanked(kind, freshNow[0] as Ranked<StatsfmArtist>),
    }
  }

  const newArtists = fresh("artist", artistLists)
  const newAlbums = fresh("album", albumLists)
  const newTracks = fresh("track", trackLists)

  const tagTotals = new Map<string, number>()
  for (const week of weeklyTags) for (const [tag, n] of week) tagTotals.set(tag, (tagTotals.get(tag) ?? 0) + n)
  const topTags = [...tagTotals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)

  const favouriteIds = new Set(favourites.map(({ item }) => item.id))
  const fromFavourites = (list: Ranked<StatsfmArtist>[]) =>
    list.filter(({ item }) => favouriteIds.has(item.id)).reduce((sum, { streams }) => sum + (streams ?? 0), 0)

  const fingerprintOf = (totals: Totals, days: number[], discovery: number, artists: Ranked<StatsfmArtist>[], tags?: Map<string, number>) => ({
    consistency: share(days.filter(Boolean).length, 7),
    discovery,
    variance: share(tags?.size ?? 0, tagTotals.size),
    concentration: share(fromFavourites(artists), totals.count),
    replay: share(totals.count - totals.cardinality.tracks, totals.count),
  })
  const nowPrint = fingerprintOf(week, daily.map((day) => day.plays), newArtists.share.value, artistLists[0], weeklyTags.at(-1))
  const prevPrint = fingerprintOf(previous, daily.map((day) => day.previous), newArtists.share.previous, artistLists[1], weeklyTags.at(-2))
  const fingerprint: Fingerprint[] = [
    { key: "consistency", label: "Consistency", description: "Days of the week you listened on." },
    { key: "discovery", label: "Discovery rate", description: "Share of artists you heard for the first time." },
    { key: "variance", label: "Variance", description: "How many of the last five weeks' genres you touched this week." },
    { key: "concentration", label: "Concentration", description: "Share of plays from your all-time top 10 artists." },
    { key: "replay", label: "Replay rate", description: "Share of plays that were repeats of a song." },
  ].map((item) => ({
    ...item,
    value: nowPrint[item.key as keyof typeof nowPrint],
    previous: prevPrint[item.key as keyof typeof prevPrint],
  }))

  const decadeOf = (year: number) => (year < 1960 ? "Pre-1960" : `${Math.floor(year / 10) * 10}s`)
  const decadeLabels = ["Pre-1960", "1960s", "1970s", "1980s", "1990s", "2000s", "2010s", "2020s"]
  const decadeMap = new Map<string, { plays: number; top?: Ranked<StatsfmAlbum> }>(decadeLabels.map((label) => [label, { plays: 0 }]))
  for (const entry of albumLists[0]) {
    const released = entry.item.releaseDate
    if (released === null || released === undefined) continue
    const bucket = decadeMap.get(decadeOf(new Date(released).getUTCFullYear()))
    if (!bucket) continue
    bucket.plays += entry.streams ?? 0
    if (!bucket.top || (entry.streams ?? 0) > (bucket.top.streams ?? 0)) bucket.top = entry
  }
  const decades: Decade[] = [...decadeMap.entries()].map(([label, bucket]) => ({
    label,
    plays: bucket.plays,
    top: bucket.top && toRanked("album", bucket.top),
  }))

  const topFive = (kind: Kind, list: Ranked<StatsfmArtist | StatsfmAlbum | StatsfmTrack>[]) => list.slice(0, 5).map((entry) => toRanked(kind, entry))

  return {
    username: STATSFM_USER,
    profileUrl: STATSFM_PROFILE,
    start,
    end,
    scrobbles: { value: week.count, previous: previous.count },
    days: daily,
    hours,
    artists: { value: week.cardinality.artists, previous: previous.cardinality.artists },
    albums: { value: week.cardinality.albums, previous: previous.cardinality.albums },
    tracks: { value: week.cardinality.tracks, previous: previous.cardinality.tracks },
    topArtists: topFive("artist", artistLists[0]),
    topAlbums: topFive("album", albumLists[0]),
    topTracks: topFive("track", trackLists[0]),
    newArtists,
    newAlbums,
    newTracks,
    fingerprint,
    tags: {
      weekStarts,
      series: topTags.map(([name]) => ({ name, weeks: weeklyTags.map((week) => week.get(name) ?? 0) })),
    },
    decades: { list: decades, dated: decades.reduce((sum, decade) => sum + decade.plays, 0) },
    listeningMinutes: { value: Math.round(week.durationMs / 60000), previous: Math.round(previous.durationMs / 60000) },
    busiestDay: { date: busiest.date, plays: busiest.plays, previous: prevBusiest },
  }
}
