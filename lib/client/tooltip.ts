const LINGER = 120
const EDGE = 8
const ARROW = 11

let tip: HTMLElement | undefined
let label: HTMLElement
let current: HTMLElement | null = null
let timer: ReturnType<typeof setTimeout> | undefined

const create = () => {
  tip = document.createElement("div")
  tip.className = "travel-tip"
  tip.setAttribute("aria-hidden", "true")
  label = document.createElement("span")
  tip.append(label)
  document.body.append(tip)
  return tip
}

const hide = () => {
  clearTimeout(timer)
  current = null
  tip?.removeAttribute("data-open")
}

const find = (target: EventTarget | null) => {
  if (!(target instanceof Element)) return null
  const item = target.closest<HTMLElement>("[data-tip], [title]")
  return item?.closest("[data-tips]") ? item : null
}

const show = (item: HTMLElement) => {
  clearTimeout(timer)
  if (item === current) return
  if (item.title) {
    item.dataset.tip = item.title
    item.removeAttribute("title")
  }
  const box = tip ?? create()
  const travelling = box.hasAttribute("data-open")
  current = item
  label.textContent = item.dataset.tip ?? ""
  box.toggleAttribute("data-wide", item.hasAttribute("data-tip-wide"))

  const rect = item.getBoundingClientRect()
  const gap = Number(item.closest<HTMLElement>("[data-tips]")?.dataset.tips) || 10
  const width = label.offsetWidth
  const centre = rect.left + rect.width / 2
  const left = Math.round(Math.max(EDGE, Math.min(centre - width / 2, document.documentElement.clientWidth - width - EDGE)))
  const arrow = Math.max(ARROW, Math.min(centre - left, width - ARROW))

  box.toggleAttribute("data-still", !travelling)
  box.style.width = `${width}px`
  box.style.setProperty("--arrow", `${arrow}px`)
  box.style.translate = `${left}px ${Math.round(rect.top - gap - box.offsetHeight)}px`
  if (!travelling) void box.offsetWidth
  box.removeAttribute("data-still")
  box.setAttribute("data-open", "")
}

document.addEventListener("pointerover", (event) => {
  if (event.pointerType !== "mouse") return
  const item = find(event.target)
  if (item) return show(item)
  if (!current) return
  clearTimeout(timer)
  timer = setTimeout(hide, LINGER)
})

document.addEventListener("focusin", (event) => {
  const item = find(event.target)
  if (item?.matches(":focus-visible, [data-tip-wide]")) show(item)
})
document.addEventListener("focusout", hide)
document.documentElement.addEventListener("pointerleave", hide)
addEventListener("scroll", hide, { capture: true, passive: true })
