import "server-only"
import { PostgrestClient } from "@supabase/postgrest-js"
import { connection } from "next/server"
import { cache } from "react"
import type { Database } from "@/lib/database.types"
import { neonAuth } from "./auth"
import { isReadonlyCookieError } from "./cookies"

export type DataClient = PostgrestClient<Database>

/**
 * Neon Auth saves any cookies its server sends back, but a page cannot write
 * cookies while it renders, so the call throws even though it succeeded
 * upstream. The proxy has already refreshed the browser's cookies by then, and
 * a second call gets no new cookies back: try once more.
 */
async function once<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call()
  } catch (error) {
    if (!isReadonlyCookieError(error)) throw error
    return call()
  }
}

export const getAuthSession = cache(async () => {
  // Neon session and token requests must run after Next.js prerendering.
  await connection()
  return once(() => neonAuth().getSession())
})

export const createClient = cache(async (): Promise<DataClient> => {
  const { data: session } = await getAuthSession()
  const { data } = session ? await once(() => neonAuth().token()) : { data: null }
  if (session && !data?.token) throw new Error("Could not authenticate to the database.")
  return new PostgrestClient<Database>(process.env.NEON_DATA_API_URL!, {
    headers: data?.token ? { Authorization: `Bearer ${data.token}` } : {},
    fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
  })
})
