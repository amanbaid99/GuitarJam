import { describe, expect, it } from "vitest"
import { applySetCookies, isReadonlyCookieError } from "./cookies"

describe("applySetCookies", () => {
  it("replaces a stale cookie and keeps the others", () => {
    const out = applySetCookies("a=1; __Secure-neon-auth.local.session_data=old", [
      "__Secure-neon-auth.local.session_data=new; Path=/; HttpOnly; Secure; Max-Age=300",
    ])
    expect(out).toBe("a=1; __Secure-neon-auth.local.session_data=new")
  })

  it("adds a new cookie when there was no Cookie header", () => {
    expect(applySetCookies(null, ["x=2; Path=/"])).toBe("x=2")
  })

  it("removes a cookie cleared with Max-Age=0 or a past Expires", () => {
    const now = Date.parse("2026-12-25T00:00:00Z")
    const out = applySetCookies("a=1; b=2; c=3", ["a=; Max-Age=0", "b=gone; Expires=Thu, 01 Jan 1970 00:00:00 GMT"], now)
    expect(out).toBe("c=3")
  })

  it("keeps values that contain an equals sign", () => {
    expect(applySetCookies("", ["t=abc==; Path=/"])).toBe("t=abc==")
  })
})

describe("isReadonlyCookieError", () => {
  it("recognises the Next.js read-only cookies error", () => {
    expect(isReadonlyCookieError(new Error("Cookies can only be modified in a Server Action or Route Handler."))).toBe(true)
    expect(isReadonlyCookieError(new Error("network"))).toBe(false)
  })
})
