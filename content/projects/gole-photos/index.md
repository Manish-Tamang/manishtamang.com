---
title: "Gole Photos"
tagline: "An open-source, encrypted alternative to Google Photos"
description: "A personal photo and video library that encrypts every file before upload and keeps the ciphertext on Sanity's free asset storage, with Google sign-in and a native Android app that backs up the camera roll."
metaDescription: "Gole Photos is an open-source Google Photos alternative: files are encrypted with AES-256-GCM before upload, stored on Sanity, with a web app and a native Android app."
date: "2026-12-04T00:00:00.000Z"
updated: "2026-12-06T00:00:00.000Z"
projectUrl: "https://golephotos.vercel.app"
githubUrl: "https://github.com/Manish-Tamang/gole-photos"
tech: ["TanStack Start", "React", "TypeScript", "Tailwind CSS", "Sanity", "Supabase", "Better Auth", "Kotlin", "Jetpack Compose", "Cloudflare Workers"]
cover: ./cover.webp
coverAlt: "The Gole Photos sign-in page: Sign in to Gole Photos, Continue with Google"
---

Gole Photos is my own Google Photos. Every photo and video is encrypted before it leaves the device, so the storage provider only ever holds random bytes. It runs on free tiers: Sanity's Free plan gives 100 GB of asset storage and 100 GB of bandwidth a month.

My whole library lives in it now, a few thousand photos and videos, including everything I moved over from Google Takeout.

## How it works

- **Encrypted at rest.** Each file gets its own random AES-256-GCM key, which is wrapped by a library key. Files are cut into 3 MiB encrypted chunks and stored as Sanity file assets, up to 2 GB per file.
- **Records in Supabase.** The item records (wrapped keys and sealed metadata) live in a Supabase table, so the library uses no Sanity documents and never hits the 10,000-document limit.
- **Google sign-in.** [Better Auth](https://www.better-auth.com) with Google, limited to an email allowlist. The library key is held on the server, wrapped with a secret, so there's no passphrase to remember.
- **Uploads skip the app server.** A small Cloudflare Worker takes uploads with short-lived signed tickets and streams them straight to Sanity.
- **Streaming video.** A service worker decrypts range requests on the fly, so videos start playing and can be scrubbed before they've fully downloaded.

## The library

A justified-rows timeline by capture date (from EXIF, MP4 headers, or the file name for WhatsApp-style files), memories, favourites, videos, albums, archive, a bin, recently added and a storage view sorted by size. It follows the system's light or dark theme.

## The Android app

A native app in Kotlin and Jetpack Compose, about 1.6 MB. It signs in with Google through Credential Manager, streams videos, and backs up the camera folder automatically on Wi-Fi. Uploads are resumable, so a large video picks up where it left off when the phone kills the app. Releases are on [GitHub](https://github.com/Manish-Tamang/gole-photos/releases).
