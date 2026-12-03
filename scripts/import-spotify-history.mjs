import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

const folder = process.argv[2]
if (!folder) throw new Error("Usage: node --env-file=.env scripts/import-spotify-history.mjs <Spotify Extended Streaming History folder>")

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY")

const headers = {
  apikey: SUPABASE_SERVICE_ROLE_KEY,
  authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
  "content-type": "application/json",
  prefer: "resolution=ignore-duplicates",
}

const rows = new Map()
for (const file of readdirSync(folder).filter((name) => /^Streaming_History_Audio_.*\.json$/.test(name))) {
  for (const play of JSON.parse(readFileSync(join(folder, file), "utf8"))) {
    if (!play.master_metadata_track_name || !play.master_metadata_album_artist_name || play.ms_played < 30000) continue
    const row = {
      played_at: play.ts,
      track: play.master_metadata_track_name,
      artist: play.master_metadata_album_artist_name,
      album: play.master_metadata_album_album_name || null,
      ms_played: play.ms_played,
      spotify_id: play.spotify_track_uri?.split(":").at(-1) ?? null,
      statsfm_id: null,
      source: "spotify",
    }
    rows.set(`${row.played_at}\u0000${row.track}`, row)
  }
}

const list = [...rows.values()]
for (let i = 0; i < list.length; i += 1000) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/listening_streams?on_conflict=played_at,track`, {
    method: "POST",
    headers,
    body: JSON.stringify(list.slice(i, i + 1000)),
  })
  if (!response.ok) throw new Error(`Supabase ${response.status}: ${await response.text()}`)
}
console.log(`Imported ${list.length} plays`)
