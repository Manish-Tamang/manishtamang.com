import type { APIRoute } from "astro"
import { getCollection } from "astro:content"
import { getPosts, postPath } from "@/lib/blog"
import { staticPages } from "@/lib/routes"
import { pageDescription, pageText } from "@/lib/search-index.mjs"
import { otherSlashPages, slashPages } from "@/data/slash-pages"
import { entries as designEntries } from "@/data/design-system"

const labels: Record<string, string> = { "/": "Home", "/digitalpathshala": "Digital Pathshala" }
const label = (path: string) => labels[path] ?? path.charAt(1).toUpperCase() + path.slice(2)

const requestTime = new Set(["/guestbook"])

export const GET: APIRoute = async ({ url }) => {
  const posts = await getPosts()
  const projects = (await getCollection("projects")).sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
  const descriptions = new Map<string, string>(otherSlashPages.map(({ href, description }) => [href, description]))

  const entries = [
    ...staticPages.map(({ path }) => ({
      title: label(path),
      href: path,
      type: "Page",
      text: descriptions.get(path) ?? "",
      body: "",
    })),
    ...slashPages.map(({ href, label, description }) => ({
      title: label,
      href: href as string,
      type: "Page",
      text: description as string,
      body: "",
    })),
    ...posts.map((post) => ({
      title: post.data.title,
      href: postPath(post),
      type: post.data.kind === "docs" ? "Docs" : "Post",
      text: post.data.description,
      body: "",
    })),
    ...projects.map(({ id, data }) => ({
      title: data.title,
      href: `/projects/${id}`,
      type: "Project",
      text: data.tagline ?? data.description,
      body: "",
    })),
    { title: "Design system", href: "/design-system", type: "Design", text: "", body: "" },
    ...designEntries.map(({ slug, name, text }) => ({
      title: name,
      href: `/design-system/${slug}`,
      type: "Design",
      text,
      body: "",
    })),
  ]

  if (import.meta.env.DEV) {
    const queue = entries.filter(({ href }) => !requestTime.has(href))
    const worker = async () => {
      for (let entry = queue.shift(); entry; entry = queue.shift()) {
        const response = await fetch(new URL(entry.href, url)).catch(() => null)
        if (!response?.ok) continue
        const html = await response.text()
        entry.body = pageText(html)
        entry.text ||= pageDescription(html)
      }
    }
    await Promise.all(Array.from({ length: 6 }, worker))
  }

  return Response.json(entries)
}
