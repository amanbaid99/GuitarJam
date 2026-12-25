import Link from "next/link"
import { Suspense } from "react"
import { getGoToSet, getLibrary } from "@/lib/data"
import { todayISO } from "@/lib/dates"
import { lastPractisedLabel, upNext } from "@/lib/songs"
import { SeedButton } from "../seed-button"
import { RepertoireView } from "./repertoire-view"

export const metadata = { title: "Songs" }

export default function RepertoirePage({ searchParams }: PageProps<"/repertoire">) {
  return (
    <main className="flex flex-col gap-4">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Songs</h1>
        <Link
          href="/repertoire/add"
          aria-label="Add song"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-2 text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </Link>
      </header>
      <Suspense fallback={<ListSkeleton />}>
        <Repertoire searchParams={searchParams} />
      </Suspense>
    </main>
  )
}

async function Repertoire({ searchParams }: { searchParams: PageProps<"/repertoire">["searchParams"] }) {
  const tag = (await searchParams).tag === "1"
  const lib = await getLibrary()
  if (!lib.ok) {
    return (
      <p className="card text-danger" role="alert">
        Could not load your songs: {lib.error}
      </p>
    )
  }

  if (lib.songs.length === 0) {
    return <Starter isOwner={lib.role === "owner"} hasFamilies={lib.families.length > 0} />
  }

  const goTo = await getGoToSet()
  const today = todayISO()
  const next = upNext(lib.songs, today)
  return (
    <>
      <section aria-label="Up next" className="card flex flex-col gap-3">
        {(next.learning || next.rusty) && (
          <ul className="flex flex-col divide-y divide-border">
            {next.learning && (
              <li>
                <Link href={`/repertoire/${next.learning.id}`} className="flex min-h-14 items-center justify-between gap-3 py-2">
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-muted">Learning</span>
                    <span className="block truncate text-lg font-semibold">{next.learning.title}</span>
                  </span>
                  <span className="shrink-0 text-sm text-muted">{lastPractisedLabel(next.learning.last_practised, today)}</span>
                </Link>
              </li>
            )}
            {next.rusty && (
              <li>
                <Link href={`/repertoire/${next.rusty.id}`} className="flex min-h-14 items-center justify-between gap-3 py-2">
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-muted">Keep it fresh</span>
                    <span className="block truncate text-lg font-semibold">{next.rusty.title}</span>
                  </span>
                  <span className="shrink-0 text-sm text-muted">
                    {next.rusty.last_practised ? lastPractisedLabel(next.rusty.last_practised, today) : "Not played here yet"}
                  </span>
                </Link>
              </li>
            )}
          </ul>
        )}
        <div className="grid gap-2 sm:grid-cols-2">
          <Link href="/jam" className="btn-primary">Start a jam</Link>
          <Link href={goTo ? `/perform/set/${goTo}` : "/sets#my-sets"} className="btn-ghost">
            {goTo ? "Play my go-to set" : "Choose a set"}
          </Link>
        </div>
      </section>
      <RepertoireView families={lib.families} songs={lib.songs} initiallyTagging={tag} />
    </>
  )
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <div className="h-14 animate-pulse rounded-2xl bg-surface" />
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="h-20 animate-pulse rounded-3xl bg-surface" />
      ))}
    </div>
  )
}

/** First visit: an empty library. */
function Starter({ isOwner, hasFamilies }: { isOwner: boolean; hasFamilies: boolean }) {
  return (
    <section className="card flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold">Welcome to My Jamm</h2>
        <p className="mt-1 text-muted">
          Keep your version of every song in one place: chords, key, capo and your own lyrics. Then
          build a set for any room.
        </p>
      </div>
      <Link href="/repertoire/add" className="btn-primary">Add your first song</Link>
      {isOwner ? (
        <SeedButton label="Load my repertoire" />
      ) : (
        !hasFamilies && <SeedButton label="Set up the 4 song groups" />
      )}
      <p className="text-xs text-muted">Tip: screenshot your notes app list and import it in one go.</p>
    </section>
  )
}
