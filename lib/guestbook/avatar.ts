export const adminAvatar = "https://avatars.githubusercontent.com/Manish-Tamang"

export function smallAvatar(url: string, size = 64) {
  if (!URL.canParse(url)) return url
  const parsed = new URL(url)
  if (parsed.hostname === "avatars.githubusercontent.com") {
    parsed.searchParams.set("s", String(size))
    return parsed.href
  }
  if (parsed.hostname.endsWith(".googleusercontent.com")) return url.replace(/=s\d+(-c)?$/, `=s${size}-c-rw`)
  return url
}
