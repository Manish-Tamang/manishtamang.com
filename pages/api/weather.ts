import type { APIRoute } from "astro"
import { OPENWEATHER_API_KEY, OPENWEATHER_LOCATION } from "astro:env/server"

export const prerender = false

type OpenWeather = {
  name: string
  main: { temp: number }
  weather: { main: string; description: string; icon: string }[]
}

const empty = () => Response.json(null, { headers: { "Cache-Control": "public, s-maxage=60" } })

export const GET: APIRoute = async () => {
  if (!OPENWEATHER_API_KEY) return empty()

  const url = new URL("https://api.openweathermap.org/data/2.5/weather")
  url.searchParams.set("q", OPENWEATHER_LOCATION)
  url.searchParams.set("units", "metric")
  url.searchParams.set("appid", OPENWEATHER_API_KEY)

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) })
    if (!response.ok) return empty()
    const data = (await response.json()) as OpenWeather
    const [condition] = data.weather

    return Response.json(
      {
        city: data.name,
        temp: Math.round(data.main.temp),
        description: condition?.description ?? "",
        icon: condition?.icon ?? "",
      },
      { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800" } },
    )
  } catch {
    return empty()
  }
}
