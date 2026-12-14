---
title: "Gole Photos"
tagline: "An open-source, encrypted alternative to Google Photos"
description: "A personal photo and video library that encrypts every file before upload and keeps the ciphertext on Sanity's free asset storage, with Google sign-in and a native Android app that backs up the camera roll."
metaDescription: "Gole Photos is an open-source Google Photos alternative: files are encrypted with AES-256-GCM before upload, stored on Sanity, with a web app and a native Android app."
date: "2026-12-04T00:00:00.000Z"
updated: "2026-12-14T00:00:00.000Z"
projectUrl: "https://golephotos.vercel.app"
githubUrl: "https://github.com/Manish-Tamang/gole-photos"
tech: ["TanStack Start", "React", "TypeScript", "Tailwind CSS", "Sanity", "Supabase", "Better Auth", "Mux Player", "Kotlin", "Jetpack Compose", "Cloudflare Workers"]
cover: ./cover.webp
coverAlt: "The Gole Photos sign-in page: Sign in to Gole Photos, Continue with Google"
borderless: true
---

Gole Photos is my own Google Photos. Every photo and video is encrypted before it leaves the device, so the storage provider only ever holds random bytes. It runs on free tiers: Sanity's Free plan gives 100 GB of asset storage and 100 GB of bandwidth a month, with no card needed.

My whole library lives in it now, a few thousand photos and videos, including everything I moved over from Google Takeout.

<figure>

![The Gole Photos web app: a memories row and a timeline of photos grouped by day, with the photos blurred](./desktop-photos.webp)

<figcaption>The web app, with memories along the top and the timeline grouped by day. Photos are blurred here.</figcaption>

</figure>

## How it works

- **Encrypted at rest.** Each file gets its own random AES-256-GCM key, which is wrapped by a library key. Files are cut into 3 MiB encrypted chunks and stored as Sanity file assets, up to 2 GB per file.
- **Records in Supabase.** The item records (wrapped keys and sealed metadata) live in a Supabase table, so the library uses no Sanity documents and never hits the 10,000-document limit.
- **Google sign-in.** [Better Auth](https://www.better-auth.com) with Google, limited to an email allowlist. The library key is held on the server, wrapped with a secret, so there's no passphrase to remember.
- **Uploads skip the app server.** A small Cloudflare Worker takes uploads with short-lived signed tickets and streams them straight to Sanity. It's optional: without it, uploads go through the app.
- **Streaming video.** A service worker decrypts range requests on the fly, so videos start playing and can be scrubbed before they've fully downloaded. Playback uses Mux Player, with tracking off.

## The library

A justified-rows timeline by capture date (from EXIF, MP4 headers, or the file name for WhatsApp-style files), memories, favourites, videos, albums, archive, a bin, recently added and a storage view sorted by size. There's multi-select and a full-screen viewer, and it follows the system's light or dark theme. The web and Android apps share the same encrypted flags, so a favourite or an archived photo shows up on both.

<figure>

![The storage page, showing 29 GB of 100 GB used, split into photos, videos and the bin](./desktop-storage.webp)

<figcaption>The storage page, with photos, videos and the bin by size.</figcaption>

</figure>

## The Android app

A native app in Kotlin and Jetpack Compose, about 1.8 MB. It signs in with Google through Credential Manager, decrypts on the phone with the same format as the web app, and streams videos. It backs up the camera folder, and any other folders you choose, automatically in the background, on Wi-Fi only if you want. Uploads are resumable, so a large video picks up where it left off when the phone kills the app. Releases are on [GitHub](https://github.com/Manish-Tamang/gole-photos/releases).

<div class="phones">

<figure>

![The Photos tab of the Android app, with the photos blurred](./phone-photos.jpg)

<figcaption>The Photos tab, with photos blurred.</figcaption>

</figure>

<figure>

![The Collections tab, with favourites, videos, archive, bin and storage use](./phone-collections.jpg)

<figcaption>The Collections tab: favourites, videos, archive, bin and storage.</figcaption>

</figure>

</div>

## Security

Every key, metadata record and chunk is authenticated with AES-GCM and bound to its item, so swapping, reordering or tampering fails to decrypt. Asset URLs are public on Sanity's CDN, but they only ever serve ciphertext.

It isn't end-to-end encrypted, though. The library key is stored in Supabase, wrapped with a secret on the server, so the server can decrypt the library. That's the trade-off for signing in with Google instead of typing a passphrase. The full format and threat model are in [SECURITY.md](https://github.com/Manish-Tamang/gole-photos/blob/main/SECURITY.md).

## Run your own

The code is MIT-licensed. [Self-hosting Gole Photos](/self-hosting-gole-photos) walks through the whole setup on free plans: Sanity, Supabase, Vercel, the optional upload Worker and the Android app.
