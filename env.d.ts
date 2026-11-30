/// <reference types="astro/client" />

/** Blog slugs and titles, injected by astro.config.mjs for server routes. */
declare const __BLOG_INDEX__: { slug: string; title: string }[]

interface Window {
  umami?: { track(event: string, data?: Record<string, string | number | boolean>): void }
}
