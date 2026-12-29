/*
 * Reactions under a blog post (components/blog/Reactions.astro): loads the live
 * counts and the visitor's pick, then sets, switches or clears it. The click shows
 * straight away and is undone if the server refuses it (limits or an outage).
 */
import { play } from "@/lib/client/sound"

type Counts = Record<string, number>
type State = { counts: Counts; mine: string | null }

const root = document.querySelector<HTMLElement>("[data-reactions]")

const confettiColors = ["var(--color-blue)", "var(--color-pink)", "var(--color-orange)", "var(--color-green)"]

const confetti = (origin: HTMLElement) => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
  const { left, top, width, height } = origin.getBoundingClientRect()
  const x = left + width / 2
  const y = top + height / 2
  const tone = getComputedStyle(origin).color

  for (let i = 0; i < 18; i++) {
    const piece = document.createElement("span")
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1
    const distance = 40 + Math.random() * 50
    const dx = Math.cos(angle) * distance
    const dy = Math.sin(angle) * distance
    const spin = (Math.random() - 0.5) * 720
    const round = i % 3 === 0

    Object.assign(piece.style, {
      position: "fixed",
      left: `${x}px`,
      top: `${y}px`,
      width: round ? "5px" : "6px",
      height: round ? "5px" : "3px",
      borderRadius: round ? "50%" : "1px",
      background: i % 2 ? tone : confettiColors[i % confettiColors.length],
      pointerEvents: "none",
      zIndex: "50",
    })
    document.body.append(piece)

    const animation = piece.animate(
      [
        { transform: "translate(-50%, -50%) rotate(0deg)", opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(calc(-50% + ${dx * 1.2}px), calc(-50% + ${dy + 45}px)) rotate(${spin}deg)`, opacity: 0 },
      ],
      { duration: 750 + Math.random() * 300, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
    )
    animation.onfinish = () => piece.remove()
  }
}

if (root) {
  const endpoint = `/api/blog-reactions/${root.dataset.reactions}`
  const buttons = [...root.querySelectorAll<HTMLButtonElement>("[data-reaction]")]
  const status = root.querySelector<HTMLElement>("[data-reaction-status]")!

  let state: State = {
    counts: Object.fromEntries(
      buttons.map((button) => [button.dataset.reaction!, Number(button.querySelector("[data-count]")!.textContent!.replace(/\D/g, ""))]),
    ),
    mine: null,
  }
  let busy = false
  let statusTimer: ReturnType<typeof setTimeout> | undefined

  const render = () => {
    for (const button of buttons) {
      const reaction = button.dataset.reaction!
      button.setAttribute("aria-pressed", String(reaction === state.mine))
      button.querySelector("[data-count]")!.textContent = (state.counts[reaction] ?? 0).toLocaleString("en-GB")
    }
  }

  const say = (message: string) => {
    clearTimeout(statusTimer)
    status.textContent = message
    statusTimer = setTimeout(() => (status.textContent = ""), 4000)
  }

  fetch(endpoint)
    .then((response) => (response.ok ? response.json() : null))
    .then((data: State | null) => {
      if (!data || busy) return
      state = data
      render()
    })
    .catch(() => {})

  for (const button of buttons) {
    button.addEventListener("click", async () => {
      if (busy) return
      const reaction = button.dataset.reaction!
      const next = state.mine === reaction ? null : reaction
      const previous = state

      // Optimistic: move one count from the old pick to the new one
      const counts = { ...state.counts }
      if (state.mine) counts[state.mine] = Math.max(0, counts[state.mine] - 1)
      if (next) counts[next] += 1
      state = { counts, mine: next }
      render()
      if (next) confetti(button)
      play(next ? "pop" : "off")

      busy = true
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ reaction: next }),
        })
        const data = await response.json().catch(() => null)
        if (!response.ok || !data?.counts) {
          throw new Error(response.status === 429 ? "Easy there, try again in a minute" : "Couldn't save that, try again later")
        }
        state = data
      } catch (error) {
        state = previous
        // A network failure is a TypeError with the browser's own wording; keep ours
        say(error instanceof Error && !(error instanceof TypeError) ? error.message : "Couldn't save that, try again later")
      } finally {
        busy = false
        render()
      }
    })
  }
}
