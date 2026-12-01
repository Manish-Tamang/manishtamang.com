import type { APIRoute } from "astro"
import { getAllViews } from "@/lib/blog/views"

export const prerender = false

export const GET: APIRoute = async () => {
  try {
    return Response.json(await getAllViews(), {
      headers: { "cache-control": "public, s-maxage=60, stale-while-revalidate=600" },
    })
  } catch (error) {
    console.error(error)
    return Response.json({ error: "Views unavailable" }, { status: 503 })
  }
}
