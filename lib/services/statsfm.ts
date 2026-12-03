import { supabase } from "@/lib/services/supabase"

export const STATSFM_USER = "golecodes"
export const STATSFM_PROFILE = `https://stats.fm/${STATSFM_USER}`
export const TIME_ZONE = "Asia/Kathmandu"

const ROOT = "https://api.stats.fm/api/v1"

export interface NowPlaying {
  isPlaying: boolean
  title?: string
  artist?: string
  album?: string
  albumImageUrl?: string
  songUrl?: string
}

export interface RecentTrack extends NowPlaying {
  title: string
  artist: string
  playedAt?: number
}

export interface TopItem {
  name: string
  artist?: string
  plays?: number
  imageUrl?: string
  url: string
}

interface ExternalIds {
  spotify?: string[]
}

export interface StatsfmArtist {
  id: number
  name: string
  image?: string | null
  genres?: string[]
  externalIds?: ExternalIds
}

export interface StatsfmAlbum {
  id: number
  name: string
  image?: string | null
  releaseDate?: number | null
  artists?: StatsfmArtist[]
  externalIds?: ExternalIds
}

export interface StatsfmTrack {
  id: number
  name: string
  durationMs: number
  albums: StatsfmAlbum[]
  artists: StatsfmArtist[]
  externalIds?: ExternalIds
}

export interface Ranked<T> {
  position: number
  streams: number | null
  playedMs?: number | null
  item: T
}

type Params = Record<string, string | number>

export const statsfmApi = async (path: string, params: Params = {}, attempt = 0): Promise<any> => {
  const query = new URLSearchParams(Object.entries(params).map(([name, value]) => [name, String(value)]))
  const response = await fetch(`${ROOT}/${path}${query.size ? `?${query}` : ""}`, { signal: AbortSignal.timeout(8000) })

  if ((response.status === 429 || response.status >= 500) && attempt < 2) {
    await new Promise((resolve) => setTimeout(resolve, 800 * (attempt + 1)))
    return statsfmApi(path, params, attempt + 1)
  }
  if (!response.ok) throw new Error(`stats.fm ${path} failed (${response.status})`)
  return response.json()
}

export const statsfm = (path: string, params: Params = {}) => statsfmApi(`users/${STATSFM_USER}/${path}`, params)

export const linkTo = (kind: "artist" | "album" | "track", item: { id: number; externalIds?: ExternalIds }) => {
  const spotify = item.externalIds?.spotify?.[0]
  return spotify ? `https://open.spotify.com/${kind}/${spotify}` : `https://stats.fm/${kind}/${item.id}`
}

export const artistNames = (artists: StatsfmArtist[]) => artists.map((artist) => artist.name).join(", ")

export const top = async <K extends "artist" | "album" | "track">(
  kind: K,
  params: Params,
): Promise<Ranked<K extends "artist" ? StatsfmArtist : K extends "album" ? StatsfmAlbum : StatsfmTrack>[]> => {
  const data = await statsfm(`top/${kind}s`, params)
  return (data.items ?? []).map((entry: Record<string, any>) => ({
    position: entry.position,
    streams: entry.streams,
    playedMs: entry.playedMs,
    item: entry[kind],
  }))
}

const toSong = (track: StatsfmTrack, isPlaying: boolean): NowPlaying & { title: string; artist: string } => {
  const album = track.albums[0]
  return {
    isPlaying,
    title: track.name,
    artist: artistNames(track.artists),
    album: album?.name,
    albumImageUrl: album?.image ?? undefined,
    songUrl: linkTo("track", track),
  }
}

export const getRecentTracks = async (limit = 10): Promise<RecentTrack[]> => {
  const data = await statsfm("streams/recent", { limit })
  return ((data.items ?? []) as { endTime: string; track: StatsfmTrack }[]).slice(0, limit).map(({ endTime, track }) => ({
    ...toSong(track, false),
    playedAt: Date.parse(endTime),
  }))
}

export const getNowPlaying = async (): Promise<NowPlaying> => {
  const { item } = await statsfm("streams/current")
  if (item?.track) return toSong(item.track, item.isPlaying ?? true)

  const [last] = await getRecentTracks(1)
  if (!last) return { isPlaying: false }
  const { playedAt, ...song } = last
  return song
}

export const saveLastSong = async (song: NowPlaying) => {
  await supabase("now_playing?on_conflict=id", {
    method: "POST",
    headers: { prefer: "resolution=merge-duplicates" },
    body: JSON.stringify({ id: 1, song, updated_at: new Date().toISOString() }),
  })
}

export const loadLastSong = async (): Promise<NowPlaying | undefined> => {
  const rows: { song: NowPlaying }[] | null = await supabase("now_playing?id=eq.1&select=song")
  return rows?.[0]?.song
}

export const getTopArtists = async (limit = 5): Promise<TopItem[]> => {
  const list = await top("artist", { range: "months", limit })
  return list.map(({ item, streams }) => ({
    name: item.name,
    plays: streams ?? undefined,
    imageUrl: item.image ?? undefined,
    url: linkTo("artist", item),
  }))
}

export const getTopAlbums = async (limit = 5): Promise<TopItem[]> => {
  const tracks = await top("track", { range: "months", limit: 50 })
  const albums = new Map<number, { album: StatsfmAlbum; artist?: string; score: number }>()
  for (const { position, item } of tracks) {
    const album = item.albums[0]
    if (!album) continue
    const entry = albums.get(album.id) ?? { album, artist: item.artists[0]?.name, score: 0 }
    entry.score += 51 - position
    albums.set(album.id, entry)
  }
  return [...albums.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ album, artist }) => ({
      name: album.name,
      artist,
      imageUrl: album.image ?? undefined,
      url: linkTo("album", album),
    }))
}
