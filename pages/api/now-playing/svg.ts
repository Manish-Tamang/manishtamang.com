import type { APIRoute } from "astro"
import { getNowPlaying, loadLastSong, saveLastSong, type NowPlaying } from "@/lib/services/statsfm"

// Renders the current (or last played) song as an SVG so it can be embedded
// where JS can't run, like the GitHub profile README.

export const prerender = false

const FONT = "'Segoe UI', Ubuntu, Helvetica, Arial, sans-serif"
const TEXT_X = 74
const ARTWORK_TTL = 24 * 60 * 60 * 1000

// Text colors match GitHub's light and dark themes; the README picks one with <picture>
const THEMES = {
  light: { title: "#1f2328", artist: "#59636e", rim: "#282828" },
  dark: { title: "#f0f6fc", artist: "#9198a1", rim: "#3d444d" },
}

// Last good song, so a stats.fm hiccup still shows the last thing listened to
let lastSong: NowPlaying | undefined
const thumbnailCache = new Map<string, { dataUri?: string; expires: number }>()

const escapeXml = (text: string) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)

// Only cut absurdly long names, so the image never outgrows the README column
const truncate = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text)

// SVG can't size to its text, so estimate the width from rough per-character widths
const textWidth = (text: string, fontSize: number) =>
  [...text].reduce((width, char) => {
    if (/[ il.,:;'|!I]/.test(char)) return width + 0.3
    if (/[frtj]/.test(char)) return width + 0.4
    if (/[mwMW]/.test(char)) return width + 0.88
    if (/[A-Z]/.test(char)) return width + 0.68
    if (/[\x21-\x7e]/.test(char)) return width + 0.57
    return width + 0.75
  }, 0) * fontSize

// The cover only shows at 30px, so ask Spotify and Apple Music for a small size (2x for retina)
// instead of inlining a 300–600px image into every response
const toThumbnailUrl = (url: string) => url.replace(/ab67616d0000(b273|1e02)/, "ab67616d00004851").replace(/\d+x\d+bb/, "60x60bb")

// GitHub's image proxy blocks external images inside an SVG, so inline the artwork
const toDataUri = async (url?: string) => {
  if (!url) return undefined
  const cached = thumbnailCache.get(url)
  if (cached && cached.expires > Date.now()) return cached.dataUri

  try {
    const response = await fetch(toThumbnailUrl(url))
    if (!response.ok) return undefined

    const type = response.headers.get("content-type") ?? "image/jpeg"
    const base64 = Buffer.from(await response.arrayBuffer()).toString("base64")
    const dataUri = `data:${type};base64,${base64}`
    thumbnailCache.set(url, { dataUri, expires: Date.now() + ARTWORK_TTL })
    return dataUri
  } catch {
    return undefined
  }
}

const renderCard = (song: NowPlaying, theme: keyof typeof THEMES, artwork?: string) => {
  const colors = THEMES[theme]
  const title = truncate(song.title!, 60)
  const artist = truncate(song.artist!, 60)
  // Semibold runs a little wider than the estimate
  const contentWidth = Math.max(textWidth(title, 14) * 1.06, textWidth(artist, 12))
  // The estimate runs a little wide, so this small pad keeps wider fonts from clipping
  const width = Math.ceil(TEXT_X + contentWidth + 4)

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="60" viewBox="0 0 ${width} 60" role="img" aria-label="${escapeXml(`${title} by ${artist}`)}">
    <style>
        .title { font: 600 14px ${FONT}; fill: ${colors.title}; }
        .artist { font: 400 12px ${FONT}; fill: ${colors.artist}; }
        .spin { animation: spin 4s linear infinite; transform-origin: 30px 30px; }
        @keyframes spin { to { transform: rotate(360deg); } }
    </style>
    <defs>
        <clipPath id="cover"><circle cx="30" cy="30" r="15" /></clipPath>
    </defs>

    <circle cx="30" cy="30" r="30" fill="#121212" />
    <circle cx="30" cy="30" r="29.2" fill="none" stroke="${colors.rim}" stroke-width="1" />
    <circle cx="30" cy="30" r="26.5" fill="none" stroke="#1f1f1f" stroke-width="0.5" />
    <circle cx="30" cy="30" r="23.5" fill="none" stroke="#1f1f1f" stroke-width="0.5" />
    <circle cx="30" cy="30" r="20.5" fill="none" stroke="#1f1f1f" stroke-width="0.5" />
    <g${song.isPlaying ? ` class="spin"` : ""}>
        <circle cx="30" cy="30" r="16.5" fill="#282828" stroke="#181818" stroke-width="0.5" />
        ${
          artwork
            ? `<image href="${artwork}" x="15" y="15" width="30" height="30" preserveAspectRatio="xMidYMid slice" clip-path="url(#cover)" />`
            : ""
        }
    </g>
    <circle cx="30" cy="30" r="1.6" fill="#121212" />
    <circle cx="30" cy="30" r="1.5" fill="none" stroke="#fff" stroke-opacity="0.2" stroke-width="0.5" />

    <text class="title" x="${TEXT_X}" y="26">${escapeXml(title)}</text>
    <text class="artist" x="${TEXT_X}" y="46">${escapeXml(artist)}</text>
</svg>`
}

export const GET: APIRoute = async ({ url }) => {
  const theme = url.searchParams.get("theme") === "dark" ? "dark" : "light"

  try {
    const song = await getNowPlaying()
    if (song.title && song.artist) {
      const changed =
        song.title !== lastSong?.title || song.artist !== lastSong?.artist || song.isPlaying !== lastSong?.isPlaying
      lastSong = song
      if (changed) await saveLastSong(song).catch(console.error)
    }
  } catch (error) {
    console.error(error)
    lastSong ??= await loadLastSong().catch((loadError) => {
      console.error(loadError)
      return undefined
    })
    // Can't tell if the remembered song is still playing, so stop the spin
    if (lastSong) lastSong = { ...lastSong, isPlaying: false }
  }

  if (!lastSong?.title || !lastSong.artist) {
    // Nothing to show yet; don't let GitHub cache an empty card
    return new Response(null, { status: 503, headers: { "cache-control": "no-store" } })
  }

  const svg = renderCard(lastSong, theme, await toDataUri(lastSong.albumImageUrl))

  return new Response(svg, {
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      // max-age=0 makes GitHub's image proxy refetch instead of holding an old song
      "cache-control": "public, max-age=0, s-maxage=30, stale-while-revalidate=30",
    },
  })
}
