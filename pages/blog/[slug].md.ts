import type { APIRoute, GetStaticPaths } from "astro"
import { getDevDrafts, getPosts, type Post } from "@/lib/blog"
import { postMarkdown } from "@/lib/blog/markdown"

export const getStaticPaths = (async () => {
  const posts = [...(await getPosts()), ...(await getDevDrafts())]
  return posts.map((post) => ({ params: { slug: post.id }, props: { post } }))
}) satisfies GetStaticPaths

export const GET: APIRoute<{ post: Post }> = ({ props }) =>
  new Response(postMarkdown(props.post), {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  })
