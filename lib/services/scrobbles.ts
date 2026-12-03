import { linkTo, statsfmApi, STATSFM_PROFILE, STATSFM_USER, top, type StatsfmAlbum, type StatsfmArtist } from "@/lib/services/statsfm"
import { getFirstPlays, getStreams, syncStreams, type StreamRow } from "@/lib/services/streams"
import { supabase } from "@/lib/services/supabase"

const DAY = 24 * 60 * 60 * 1000
const WEEK = 7 * DAY
const TZ_OFFSET = (5 * 60 + 45) * 60 * 1000
const TAG_WEEKS = 5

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
const hourOf = (ms: number) => new Date(ms + TZ_OFFSET).getUTCHours()
const key = (...parts: string[]) => parts.map((part) => part.toLowerCase()).join("\u0000")
const share = (part: number, whole: number) => (whole ? Math.min(100, Math.round((part / whole) * 100)) : 0)

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length)
  let next = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++
      results[index] = await fn(items[index])
    }
  })
  await Promise.all(workers)
  return results
}

const memo = new Map<string, { value: unknown; expires: number }>()
async function remember<T>(id: string, ttl: number, load: () => Promise<T>): Promise<T> {
  const hit = memo.get(id)
  if (hit && hit.expires > Date.now()) return hit.value as T
  const value = await load()
  memo.set(id, { value, expires: Date.now() + ttl })
  return value
}

interface ArtistInfo {
  image?: string
  url?: string
  genres: string[]
}

interface AlbumInfo {
  image?: string
  url?: string
  year?: number
}

interface TrackInfo {
  image?: string
}

const lookups = new Map<string, unknown>()
const unsaved = new Map<string, unknown>()
let lookupsLoaded = false

const loadLookups = async () => {
  if (lookupsLoaded) return
  for (let offset = 0; ; offset += 1000) {
    const rows: { key: string; value: unknown }[] =
      (await supabase(`listening_lookups?select=key,value&order=key&limit=1000&offset=${offset}`)) ?? []
    for (const row of rows) lookups.set(row.key, row.value)
    if (rows.length < 1000) break
  }
  lookupsLoaded = true
}

const saveLookups = async () => {
  if (!unsaved.size) return
  const rows = [...unsaved.entries()].map(([id, value]) => ({ key: id, value, updated_at: new Date().toISOString() }))
  unsaved.clear()
  await supabase("listening_lookups?on_conflict=key", {
    method: "POST",
    headers: { prefer: "resolution=merge-duplicates" },
    body: JSON.stringify(rows),
  })
}

async function lookup<T>(id: string, fallback: T, load: () => Promise<T>): Promise<T> {
  if (lookups.has(id)) return lookups.get(id) as T
  try {
    const value = await load()
    lookups.set(id, value)
    unsaved.set(id, value)
    return value
  } catch {
    return fallback
  }
}

const sameName = (a: string, b: string) => {
  const x = a.toLowerCase()
  const y = b.toLowerCase()
  return x === y || x.includes(y) || y.includes(x)
}

const EDITION = /\s*[([][^)\]]*(remaster|anniversary|deluxe|edition|version|expanded|mono|stereo|bonus|soundtrack)[^)\]]*[)\]]|\s+-\s+.*(remaster|edition).*$/gi

const findArtist = (name: string) =>
  lookup<ArtistInfo>(`artist:${name.toLowerCase()}`, { genres: [] }, async () => {
    const data = await statsfmApi("search", { query: name, type: "artist", limit: 10 })
    const match = ((data.items?.artists ?? []) as (StatsfmArtist & { followers?: number })[])
      .filter((artist) => artist.name.toLowerCase() === name.toLowerCase())
      .sort((a, b) => (b.followers ?? 0) - (a.followers ?? 0))[0]
    return match ? { image: match.image ?? undefined, url: linkTo("artist", match), genres: match.genres ?? [] } : { genres: [] }
  })

const findAlbum = (artist: string, album: string) =>
  lookup<AlbumInfo>(`album:${artist.toLowerCase()} | ${album.toLowerCase()}`, {}, async () => {
    const title = album.replace(EDITION, "").trim() || album
    const data = await statsfmApi("search", { query: title, type: "album", limit: 20 })
    const matches = ((data.items?.albums ?? []) as StatsfmAlbum[]).filter(
      (item) => item.artists?.some((credit) => sameName(credit.name, artist)) && sameName(item.name.replace(EDITION, "").trim() || item.name, title),
    )
    const years = matches.flatMap((item) => (typeof item.releaseDate === "number" ? [new Date(item.releaseDate).getUTCFullYear()] : []))
    const best = matches[0]
    return {
      image: best?.image ?? undefined,
      url: best ? linkTo("album", best) : undefined,
      year: years.length ? Math.min(...years) : undefined,
    }
  })

const findTrack = (spotifyId: string | null, statsfmId: number | null) =>
  lookup<TrackInfo>(`track:${spotifyId ?? statsfmId}`, {}, async () => {
    if (statsfmId) {
      const data = await statsfmApi(`tracks/${statsfmId}`)
      return { image: data.item?.albums?.[0]?.image ?? undefined }
    }
    if (!spotifyId) return {}
    const response = await fetch(`https://open.spotify.com/oembed?url=https://open.spotify.com/track/${spotifyId}`, {
      signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) throw new Error(`Spotify oEmbed ${response.status}`)
    return { image: (await response.json()).thumbnail_url }
  })

interface Play {
  at: number
  track: string
  artist: string
  album: string | null
  ms: number
  spotifyId: string | null
  statsfmId: number | null
}

const toPlay = (row: StreamRow): Play => ({
  at: Date.parse(row.played_at),
  track: row.track,
  artist: row.artist,
  album: row.album,
  ms: row.ms_played,
  spotifyId: row.spotify_id,
  statsfmId: row.statsfm_id,
})

type Kind = "artist" | "album" | "track"

interface Tally {
  name: string
  artist?: string
  plays: number
  spotifyId: string | null
  statsfmId: number | null
}

const idOf = (kind: Kind, play: Play) =>
  kind === "artist" ? key(play.artist) : key(play.artist, kind === "album" ? play.album! : play.track)

const tally = (plays: Play[], kind: Kind) => {
  const map = new Map<string, Tally>()
  for (const play of plays) {
    if (kind === "album" && !play.album) continue
    const id = idOf(kind, play)
    const entry = map.get(id) ?? {
      name: kind === "artist" ? play.artist : kind === "album" ? play.album! : play.track,
      artist: kind === "artist" ? undefined : play.artist,
      plays: 0,
      spotifyId: play.spotifyId,
      statsfmId: play.statsfmId,
    }
    entry.plays++
    map.set(id, entry)
  }
  return map
}

const byPlays = (map: Map<string, Tally>) =>
  [...map.entries()].sort((a, b) => b[1].plays - a[1].plays || a[1].name.localeCompare(b[1].name))

const spotifySearch = (text: string) => `https://open.spotify.com/search/${encodeURIComponent(text)}`

const toRanked = async ([, item]: [string, Tally], kind: Kind): Promise<RankedItem> => {
  if (kind === "artist") {
    const info = await findArtist(item.name)
    return { name: item.name, plays: item.plays, imageUrl: info.image, url: info.url ?? spotifySearch(item.name) }
  }
  const trackUrl = item.spotifyId ? `https://open.spotify.com/track/${item.spotifyId}` : spotifySearch(`${item.name} ${item.artist}`)
  if (kind === "album") {
    const [info, track] = await Promise.all([findAlbum(item.artist!, item.name), findTrack(item.spotifyId, item.statsfmId)])
    return { name: item.name, artist: item.artist, plays: item.plays, imageUrl: info.image ?? track.image, url: info.url ?? trackUrl }
  }
  const track = await findTrack(item.spotifyId, item.statsfmId)
  return { name: item.name, artist: item.artist, plays: item.plays, imageUrl: track.image, url: trackUrl }
}

const getFavourites = async () => {
  try {
    return new Set((await top("artist", { range: "lifetime", limit: 10 })).map(({ item }) => key(item.name)))
  } catch {
    return new Set<string>()
  }
}

export const getScrobbleReport = (now = Date.now()) => remember(`report:${dayStart(now)}`, 10 * 60 * 1000, () => buildReport(now))

async function buildReport(now: number): Promise<ScrobbleReport> {
  const end = dayStart(now)
  const start = end - WEEK
  const prevStart = start - WEEK
  const firstTagWeek = end - TAG_WEEKS * WEEK

  await syncStreams().catch((error) => console.error("Failed to sync stats.fm streams:", error))

  const [rows, firsts, favourites] = await Promise.all([
    getStreams(firstTagWeek, end),
    getFirstPlays(prevStart),
    getFavourites(),
    loadLookups().catch((error) => console.error("Failed to load music lookups:", error)),
  ])
  const all = rows.map(toPlay)

  const between = (from: number, to: number) => all.filter((play) => play.at >= from && play.at < to)
  const week = between(start, end)
  const previous = between(prevStart, start)

  const tallies = {
    artist: [tally(week, "artist"), tally(previous, "artist")],
    album: [tally(week, "album"), tally(previous, "album")],
    track: [tally(week, "track"), tally(previous, "track")],
  } as const

  const days = Array.from({ length: 7 }, (_, i) => {
    const date = start + i * DAY
    return {
      date,
      plays: week.filter((play) => play.at >= date && play.at < date + DAY).length,
      previous: previous.filter((play) => play.at >= date - WEEK && play.at < date - WEEK + DAY).length,
    }
  })
  const busiest = days.reduce((best, day) => (day.plays > best.plays ? day : best), days[0])
  const prevBusiest = Math.max(...days.map((day) => day.previous))

  const hours = Array.from({ length: 24 }, () => 0)
  for (const play of week) hours[hourOf(play.at)]++

  const firstPlayed = new Map(firsts.map((row) => [row.kind === "artist" ? `artist:${key(row.artist)}` : `${row.kind}:${key(row.artist, row.name)}`, row.first]))
  const fresh = (kind: Kind) => {
    const [current, prior] = tallies[kind]
    const isNew = (from: number, to: number) => ([id]: [string, Tally]) => {
      const first = firstPlayed.get(`${kind}:${id}`)
      return first !== undefined && first >= from && first < to
    }
    const freshNow = byPlays(current).filter(isNew(start, end))
    const freshBefore = byPlays(prior).filter(isNew(prevStart, start))
    return { entries: freshNow, share: { value: share(freshNow.length, current.size), previous: share(freshBefore.length, prior.size) } }
  }
  const newArtistData = fresh("artist")
  const newAlbumData = fresh("album")
  const newTrackData = fresh("track")

  const weekStarts = Array.from({ length: TAG_WEEKS }, (_, i) => firstTagWeek + i * WEEK)
  const weeklyArtists = weekStarts.map((from) => byPlays(tally(between(from, from + WEEK), "artist")).slice(0, 15))
  const tagArtists = [...new Map(weeklyArtists.flat().map(([id, artist]) => [id, artist.name])).entries()]
  const artistGenres = new Map(
    await mapLimit(tagArtists, 4, async ([id, name]) => [id, (await findArtist(name)).genres.slice(0, 5)] as const),
  )
  const weeklyTags = weeklyArtists.map((list) => {
    const totals = new Map<string, number>()
    for (const [id, artist] of list) {
      for (const genre of artistGenres.get(id) ?? []) totals.set(genre, (totals.get(genre) ?? 0) + artist.plays)
    }
    return totals
  })
  const tagTotals = new Map<string, number>()
  for (const totals of weeklyTags) for (const [tag, n] of totals) tagTotals.set(tag, (tagTotals.get(tag) ?? 0) + n)
  const topTags = [...tagTotals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)

  const fingerprintOf = (plays: Play[], uniqueTracks: number, discovery: number, tags: Map<string, number> | undefined) => ({
    consistency: share(new Set(plays.map((play) => dayStart(play.at))).size, 7),
    discovery,
    variance: share(tags?.size ?? 0, tagTotals.size),
    concentration: share(plays.filter((play) => favourites.has(key(play.artist))).length, plays.length),
    replay: share(plays.length - uniqueTracks, plays.length),
  })
  const nowPrint = fingerprintOf(week, tallies.track[0].size, newArtistData.share.value, weeklyTags.at(-1))
  const prevPrint = fingerprintOf(previous, tallies.track[1].size, newArtistData.share.previous, weeklyTags.at(-2))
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

  const datedAlbums = byPlays(tallies.album[0]).slice(0, 30)
  const years = await mapLimit(datedAlbums, 4, async ([, album]) => (await findAlbum(album.artist!, album.name)).year)
  const decadeOf = (year: number) => (year < 1960 ? "Pre-1960" : `${Math.floor(year / 10) * 10}s`)
  const decadeLabels = ["Pre-1960", "1960s", "1970s", "1980s", "1990s", "2000s", "2010s", "2020s"]
  const decadeMap = new Map<string, { plays: number; top?: [string, Tally] }>(decadeLabels.map((label) => [label, { plays: 0 }]))
  datedAlbums.forEach((entry, i) => {
    const year = years[i]
    if (!year) return
    const bucket = decadeMap.get(decadeOf(year))
    if (!bucket) return
    bucket.plays += entry[1].plays
    if (!bucket.top || entry[1].plays > bucket.top[1].plays) bucket.top = entry
  })
  const decades: Decade[] = await Promise.all(
    [...decadeMap.entries()].map(async ([label, bucket]) => ({
      label,
      plays: bucket.plays,
      top: bucket.top ? await toRanked(bucket.top, "album") : undefined,
    })),
  )

  const topFive = (kind: Kind, map: Map<string, Tally>) => mapLimit(byPlays(map).slice(0, 5), 5, (entry) => toRanked(entry, kind))
  const [topArtists, topAlbums, topTracks, newArtist, newAlbum, newTrack] = await Promise.all([
    topFive("artist", tallies.artist[0]),
    topFive("album", tallies.album[0]),
    topFive("track", tallies.track[0]),
    newArtistData.entries[0] && toRanked(newArtistData.entries[0], "artist"),
    newAlbumData.entries[0] && toRanked(newAlbumData.entries[0], "album"),
    newTrackData.entries[0] && toRanked(newTrackData.entries[0], "track"),
  ])

  await saveLookups().catch((error) => console.error("Failed to save music lookups:", error))

  const minutes = (plays: Play[]) => Math.round(plays.reduce((sum, play) => sum + play.ms, 0) / 60000)

  return {
    username: STATSFM_USER,
    profileUrl: STATSFM_PROFILE,
    start,
    end,
    scrobbles: { value: week.length, previous: previous.length },
    days,
    hours,
    artists: { value: tallies.artist[0].size, previous: tallies.artist[1].size },
    albums: { value: tallies.album[0].size, previous: tallies.album[1].size },
    tracks: { value: tallies.track[0].size, previous: tallies.track[1].size },
    topArtists,
    topAlbums,
    topTracks,
    newArtists: { share: newArtistData.share, top: newArtist || undefined },
    newAlbums: { share: newAlbumData.share, top: newAlbum || undefined },
    newTracks: { share: newTrackData.share, top: newTrack || undefined },
    fingerprint,
    tags: {
      weekStarts,
      series: topTags.map(([name]) => ({ name, weeks: weeklyTags.map((totals) => totals.get(name) ?? 0) })),
    },
    decades: { list: decades, dated: decades.reduce((sum, decade) => sum + decade.plays, 0) },
    listeningMinutes: { value: minutes(week), previous: minutes(previous) },
    busiestDay: { date: busiest.date, plays: busiest.plays, previous: prevBusiest },
  }
}
