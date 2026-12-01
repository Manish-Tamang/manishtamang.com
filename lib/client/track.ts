document.addEventListener(
  "click",
  (event) => {
    const element = (event.target as Element).closest<HTMLElement>("[data-track]")
    if (!element?.dataset.track) return

    const data: Record<string, string> = {}
    for (const [key, value] of Object.entries(element.dataset)) {
      if (key.startsWith("track") && key !== "track" && value) {
        data[key.charAt(5).toLowerCase() + key.slice(6)] = value
      }
    }
    window.umami?.track(element.dataset.track, data)
  },
  true,
)
