import { play } from "@/lib/client/sound"

const SETTLE = 220

for (const list of document.querySelectorAll<HTMLElement>("[data-reorder]")) {
  const key = `reorder-${list.dataset.reorder}`
  const status = document.querySelector<HTMLElement>("[data-reorder-status]")
  const rows = () => [...list.querySelectorAll<HTMLElement>(":scope > [data-reorder-item]")]
  let busy = false

  const save = () => {
    try {
      localStorage.setItem(key, JSON.stringify(rows().map((row) => row.dataset.reorderItem)))
    } catch {}
  }

  const announce = (row: HTMLElement) => {
    if (status) status.textContent = `${row.dataset.reorderItem}, position ${rows().indexOf(row) + 1} of ${rows().length}`
  }

  try {
    const saved: string[] = JSON.parse(localStorage.getItem(key) ?? "[]")
    if (saved.length) {
      const place = (row: HTMLElement) => {
        const at = saved.indexOf(row.dataset.reorderItem!)
        return at < 0 ? saved.length : at
      }
      list.append(...rows().sort((a, b) => place(a) - place(b)))
    }
  } catch {}

  const insert = (row: HTMLElement, to: number) => {
    const others = rows().filter((other) => other !== row)
    list.insertBefore(row, others[to] ?? null)
  }

  list.addEventListener("keydown", (event) => {
    const handle = (event.target as Element).closest<HTMLElement>("[data-reorder-handle]")
    const step = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0
    if (!handle || !step || busy) return
    event.preventDefault()
    const row = handle.closest<HTMLElement>("[data-reorder-item]")!
    const to = rows().indexOf(row) + step
    if (to < 0 || to >= rows().length) return
    insert(row, to)
    handle.focus()
    play("tap")
    save()
    announce(row)
  })

  list.addEventListener("pointerdown", (event) => {
    const handle = (event.target as Element).closest<HTMLElement>("[data-reorder-handle]")
    if (!handle || busy || event.button !== 0) return
    event.preventDefault()
    busy = true

    const row = handle.closest<HTMLElement>("[data-reorder-item]")!
    const all = rows()
    const from = all.indexOf(row)
    const boxes = all.map((item) => item.getBoundingClientRect())
    const own = boxes[from]
    const startY = event.clientY + scrollY
    const highest = boxes[0].top - own.top
    const lowest = boxes[boxes.length - 1].bottom - own.bottom
    let to = from

    handle.setPointerCapture(event.pointerId)
    list.setAttribute("data-sorting", "")
    row.setAttribute("data-dragging", "")
    play("lift")

    const move = (moved: PointerEvent) => {
      const dy = Math.max(highest, Math.min(lowest, moved.clientY + scrollY - startY))
      row.style.translate = `0 ${dy}px`

      const top = own.top + dy
      const bottom = own.bottom + dy
      let next = from
      all.forEach((_, i) => {
        const middle = boxes[i].top + boxes[i].height / 2
        if (i < from && top < middle) next = Math.min(next, i)
        if (i > from && bottom > middle) next = Math.max(next, i)
      })
      if (next === to) return
      to = next
      play("tick", all.length - 1 - to)
      all.forEach((item, i) => {
        if (item === row) return
        const shift = i > from && i <= to ? -own.height : i < from && i >= to ? own.height : 0
        item.style.translate = shift ? `0 ${shift}px` : ""
      })
    }

    const drop = () => {
      handle.removeEventListener("pointermove", move)
      handle.removeEventListener("pointerup", drop)
      handle.removeEventListener("pointercancel", drop)

      const landing = to > from ? boxes[to].bottom - own.bottom : boxes[to].top - own.top
      row.removeAttribute("data-dragging")
      row.setAttribute("data-landing", "")
      row.style.translate = `0 ${landing}px`
      play("drop")

      setTimeout(() => {
        list.removeAttribute("data-sorting")
        row.removeAttribute("data-landing")
        for (const item of all) item.style.translate = ""
        if (to !== from) {
          insert(row, to)
          save()
          announce(row)
        }
        busy = false
      }, SETTLE)
    }

    handle.addEventListener("pointermove", move)
    handle.addEventListener("pointerup", drop)
    handle.addEventListener("pointercancel", drop)
  })
}
