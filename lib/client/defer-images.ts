/*
 * Images marked data-defer-src start loading only when they come within 800px of
 * the screen. Native loading="lazy" starts a screen or two early, which on a short
 * page means the footer's badges load with everything else.
 */
const load = (image: HTMLImageElement) => {
  const { deferSrc, deferSrcset } = image.dataset
  image.addEventListener("load", () => (image.dataset.loaded = ""), { once: true })
  if (deferSrcset) image.srcset = deferSrcset
  if (deferSrc) image.src = deferSrc
  image.removeAttribute("data-defer-src")
}

const images = document.querySelectorAll<HTMLImageElement>("img[data-defer-src]")

if (!("IntersectionObserver" in window)) images.forEach(load)
else {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        observer.unobserve(entry.target)
        load(entry.target as HTMLImageElement)
      }
    },
    { rootMargin: "800px 0px" },
  )
  images.forEach((image) => observer.observe(image))
}
