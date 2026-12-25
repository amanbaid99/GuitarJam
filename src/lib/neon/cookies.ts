/**
 * Applies Set-Cookie headers to a request Cookie header, so a page rendered
 * after the proxy refreshed the session sees the new cookies, not the stale
 * ones the browser sent. A cookie set with Max-Age=0 or an Expires in the
 * past is removed.
 */
export function applySetCookies(cookieHeader: string | null, setCookies: string[], now = Date.now()): string {
  const jar = new Map<string, string>()
  for (const part of (cookieHeader ?? "").split(";")) {
    const eq = part.indexOf("=")
    if (eq <= 0) continue
    jar.set(part.slice(0, eq).trim(), part.slice(eq + 1).trim())
  }
  for (const header of setCookies) {
    const [pair, ...attributes] = header.split(";")
    const eq = pair.indexOf("=")
    if (eq <= 0) continue
    const name = pair.slice(0, eq).trim()
    const value = pair.slice(eq + 1).trim()
    const removed = attributes.some((attribute) => {
      const [key, raw = ""] = attribute.split("=")
      const k = key.trim().toLowerCase()
      if (k === "max-age") return Number(raw.trim()) <= 0
      if (k === "expires") {
        const at = Date.parse(raw.trim())
        return !Number.isNaN(at) && at <= now
      }
      return false
    })
    if (removed || value === "") jar.delete(name)
    else jar.set(name, value)
  }
  return [...jar].map(([name, value]) => `${name}=${value}`).join("; ")
}

/** True for Next.js refusing a cookie write while a page renders. */
export function isReadonlyCookieError(error: unknown): boolean {
  return error instanceof Error && error.message.includes("Cookies can only be modified")
}
