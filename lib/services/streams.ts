import { statsfm, statsfmApi, type StatsfmTrack } from "@/lib/services/statsfm"
import { supabase } from "@/lib/services/supabase"

const PAGE = 50
const MAX_PAGES = 40
const MIN_PLAY = 30000

export interface StreamRow {
  played_at: string
  track: string
  artist: string
  album: string | null
  ms_played: number
  spotify_id: string | null
  statsfm_id: number | null
}

interface RawStream {
  id: string
  endTime: string
  playedMs: number
  trackId: number
  albumId: number
}

const chunk = <T>(items: T[], size: number) =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, i * size + size))

export async function syncStreams() {
  const [latest]: { played_at: string }[] = (await supabase("listening_streams?select=played_at&order=played_at.desc&limit=1")) ?? []
  const since = latest ? Date.parse(latest.played_at) : 0

  const seen = new Map<string, RawStream>()
  let before = Date.now()
  for (let page = 0; page < MAX_PAGES; page++) {
    const items: RawStream[] = (await statsfm("streams", { limit: PAGE, before })).items ?? []
    const fresh = items.filter((item) => Date.parse(item.endTime) > since && !seen.has(item.id))
    for (const item of fresh) seen.set(item.id, item)
    if (!fresh.length || items.length < PAGE || items.some((item) => Date.parse(item.endTime) <= since)) break
    before = Date.parse(items.at(-1)!.endTime) + 1
  }

  const streams = [...seen.values()].filter((stream) => stream.playedMs >= MIN_PLAY)
  if (!streams.length) return 0

  const tracks = new Map<number, StatsfmTrack>()
  for (const ids of chunk([...new Set(streams.map((stream) => stream.trackId))], 50)) {
    const data = await statsfmApi("tracks/list", { ids: ids.join(",") })
    for (const track of (data.items ?? []) as StatsfmTrack[]) tracks.set(track.id, track)
  }

  const rows: StreamRow[] = streams.flatMap((stream) => {
    const track = tracks.get(stream.trackId)
    if (!track?.artists[0]) return []
    const album = track.albums.find((item) => item.id === stream.albumId) ?? track.albums[0]
    return [
      {
        played_at: stream.endTime,
        track: track.name,
        artist: track.artists[0].name,
        album: album?.name ?? null,
        ms_played: stream.playedMs,
        spotify_id: track.externalIds?.spotify?.[0] ?? null,
        statsfm_id: track.id,
      },
    ]
  })

  await supabase("listening_streams?on_conflict=played_at,track", {
    method: "POST",
    headers: { prefer: "resolution=ignore-duplicates" },
    body: JSON.stringify(rows.map((row) => ({ ...row, source: "statsfm" }))),
  })
  return rows.length
}

export async function getStreams(from: number, to: number): Promise<StreamRow[]> {
  const rows: StreamRow[] = []
  const range = `played_at=gte.${new Date(from).toISOString()}&played_at=lt.${new Date(to).toISOString()}`
  for (let offset = 0; ; offset += 1000) {
    const page: StreamRow[] =
      (await supabase(
        `listening_streams?select=played_at,track,artist,album,ms_played,spotify_id,statsfm_id&${range}&order=played_at&limit=1000&offset=${offset}`,
      )) ?? []
    rows.push(...page)
    if (page.length < 1000) return rows
  }
}

export async function getFirstPlays(since: number) {
  const rows: { kind: "artist" | "album" | "track"; artist: string; name: string; first_played: string }[] =
    (await supabase(`listening_firsts?select=kind,artist,name,first_played&first_played=gte.${new Date(since).toISOString()}`)) ?? []
  return rows.map((row) => ({ ...row, first: Date.parse(row.first_played) }))
}
