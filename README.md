<div align="center">

# manishtamang.com V5

My personal website, built with Astro. Pages ship as plain HTML with almost no JavaScript.

[![Astro](https://img.shields.io/badge/Astro-BC52EE?logo=astro&logoColor=white&style=flat-square)](https://astro.build/) [![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white&style=flat-square)](https://www.typescriptlang.org/) [![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-06B6D4?logo=tailwindcss&logoColor=white&style=flat-square)](https://tailwindcss.com/) [![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white&style=flat-square)](https://supabase.com/) [![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white&style=flat-square)](https://www.postgresql.org/) [![Better Auth](https://img.shields.io/badge/Better%20Auth-black?logo=betterauth&logoColor=white&style=flat-square)](https://www.better-auth.com/) [![Resend](https://img.shields.io/badge/Resend-black?logo=resend&logoColor=white&style=flat-square)](https://resend.com/) [![Vercel](https://img.shields.io/badge/Vercel-black?logo=vercel&logoColor=white&style=flat-square)](https://vercel.com/) [![License](https://img.shields.io/badge/License-Reference%20Only-lightgrey?style=flat-square)](./LICENSE)

[manishtamang.com](https://manishtamang.com)

<a href="https://www.dmca.com/r/l1e158e" title="DMCA.com Protection Status"><img src="https://images.dmca.com/Badges/dmca-badge-w150-5x1-02.png?ID=c4b71fdb-965c-43a1-bdfc-734439b4056b" alt="DMCA.com Protection Status" width="150"></a>

</div>

<p align="center">
  <img src="./public/images/screenshot.webp" alt="Homepage of manishtamang.com" width="860">
</p>

## Commands

| Command | Description |
| --- | --- |
| `pnpm dev` | Dev server |
| `pnpm build` | Build to `dist/` |
| `pnpm preview` | Serve the build |
| `pnpm check` | Type-check |

## Structure

```text
assets/      Images and fonts processed at build time
components/  UI, grouped by feature
content/     Blog posts and projects
data/        Editable site content
layouts/     Page shells
lib/         Logic with no markup
pages/       Routes, one folder per URL
public/      Files served as they are
scripts/     Maintenance scripts
styles/      Tokens, base styles and prose
```

## Notes

- `/guestbook` and `/dashboard` render per request, so anything they share must not use `<Image>`.
- On Vercel, set `VERCEL_DEEP_CLONE=true` so the page history under each date gets the full git log.

## License

All rights reserved. Public for reference and learning, see [LICENSE](./LICENSE).
