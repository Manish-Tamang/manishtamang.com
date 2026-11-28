import type { APIRoute } from "astro"
import { getUmamiRecentSessions } from "@/lib/services/umami"

export const prerender = false

const regions = new Intl.DisplayNames(["en"], { type: "region" })

export const GET: APIRoute = async () => {
  const [session] = await getUmamiRecentSessions(1)
  const code = session?.country?.trim()
  const valid = code && /^[a-z]{2}$/i.test(code)

  return Response.json(
    valid ? { code: code.toLowerCase(), name: regions.of(code.toUpperCase()) ?? code } : { code: null, name: null },
    { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } },
  )
}
