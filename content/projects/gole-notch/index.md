---
title: "Gole Notch"
tagline: "An animated notch for the top of your Windows screen"
description: "A small notch for Windows that springs open into music controls with synced lyrics, a file shelf, notifications, a focus timer, volume, brightness, Wi-Fi and Bluetooth. Native WPF on .NET 10, free and MIT licensed."
metaDescription: "Gole Notch is a free, open-source animated notch for Windows 10 and 11: now playing with synced lyrics, file shelf, notifications, focus timer, volume, brightness and Bluetooth."
date: "2026-11-06T00:00:00.000Z"
updated: "2026-11-27T00:00:00.000Z"
githubUrl: "https://github.com/Manish-Tamang/golesnotch"
tech: ["C#", ".NET 10", "WPF", "WinRT", "Astro"]
cover: ./cover.webp
coverAlt: "The Gole Notch website: A notch for Windows, on a real spring, with the demo notch open at the top showing the time, date and battery"
---

Closed, it's a pill at the top of the screen with the time and battery. Hover it and it springs open into music with synced lyrics, a shelf for your files, notifications and a focus timer. Leave it alone and it tucks itself into a thin strip against the top edge.

I built it because the notch app I was using kept the floating style behind a paywall. So I wrote my own from scratch. It's native C# and WPF, with no web view and no dependencies beyond .NET.

## What it does

- **Floating or classic style.** Floating sits just below the top edge as a rounded pill. Classic is joined to the edge, with shoulders that curve out into it.
- **Spring motion.** The notch moves on a physical spring, so opening and closing it quickly stays smooth. The clock, cover and timer fly from the pill into the open page and back.
- **Now playing and lyrics.** Cover, title, artist, seek and controls for Spotify, browsers and most players. Lyrics come from [LRCLIB](https://lrclib.net) and scroll in time, and the line being sung stays in the closed pill. The notch glows in the colour of the album cover.
- **File shelf.** Drag files onto the notch to keep them close, then drag them out into a chat, an email or another folder.
- **Notifications, charger and devices.** Windows notifications, charger and low battery popups, and USB drives, phones and Bluetooth devices as they connect.
- **Volume, brightness, Wi-Fi and Bluetooth.** Level popups you can drag, plus a Bluetooth panel to connect headphones and pair new devices without leaving the notch.
- **Tray.** For desktops without a taskbar, like Seelen UI, a page with the system tray's app icons.

## Download

It runs on Windows 10 (2004 or later) and Windows 11. Get the portable `Notch.exe` from [Releases](https://github.com/Manish-Tamang/golesnotch/releases/latest). It isn't code-signed yet, so SmartScreen may ask once: click **More info → Run anyway**.
