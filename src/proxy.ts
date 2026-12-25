import { NextResponse, type NextRequest } from "next/server"
import { neonAuth } from "@/lib/neon/auth"
import { applySetCookies } from "@/lib/neon/cookies"

const SESSION_TOKEN = "neon-auth.session_token"
const FORWARDED = "x-middleware-request-"

function check(request: NextRequest) {
  return neonAuth().middleware({ loginUrl: "/login", publicRoutes: ["/login", "/auth/confirm"] })(request)
}

function isLoginRedirect(response: Response) {
  const location = response.headers.get("location")
  return location !== null && new URL(location, "http://x").pathname === "/login"
}

export async function proxy(request: NextRequest) {
  let response = await check(request)

  // A session cookie but a redirect to sign-in usually means Neon Auth did not
  // answer in time, not that the session ended: ask once more before signing out.
  if (isLoginRedirect(response) && request.headers.get("cookie")?.includes(SESSION_TOKEN)) {
    response = await check(request)
  }

  // When the session was refreshed, hand the fresh cookies to the page being
  // rendered too. Otherwise the page sees the expired copy, asks Neon Auth
  // again, and fails trying to save cookies mid-render ("couldn't verify").
  const refreshed = response.headers.getSetCookie()
  if (response.headers.get("x-middleware-next") !== "1" || refreshed.length === 0) return response

  const headers = new Headers(request.headers)
  for (const [name, value] of response.headers) {
    if (name.startsWith(FORWARDED)) headers.set(name.slice(FORWARDED.length), value)
  }
  headers.set("cookie", applySetCookies(request.headers.get("cookie"), refreshed))
  const next = NextResponse.next({ request: { headers } })
  for (const cookie of refreshed) next.headers.append("Set-Cookie", cookie)
  return next
}

export const config = {
  matcher: [
    // Everything except static files, images and PWA assets.
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icon|apple-icon|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
}
