import Link from "next/link"
import { getProgress } from "@/lib/data"

/** This week at a glance: minutes, sessions against the target, the days you played, and your streak. */
export async function ProgressCard() {
  const res = await getProgress()
  if (!res.ok) return null
  const { progress: p, recentSongs } = res

  return (
    <section className="card flex flex-col gap-4" aria-label="Your progress">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">This week</h2>
          <p className="text-sm text-muted">
            {p.weekSessions} of {p.target} sessions · {p.weekMinutes} min
          </p>
        </div>
        {p.weekStreak > 0 && (
          <p className="rounded-full bg-surface-2 px-3 py-1 text-sm font-semibold">
            {p.weekStreak} {p.weekStreak === 1 ? "week" : "weeks"} in a row
          </p>
        )}
      </div>

      <ol className="grid grid-cols-7 gap-1.5" aria-label="Days practised this week">
        {p.days.map((d) => (
          <li key={d.date} className="flex flex-col items-center gap-1">
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold ${
                d.practised ? "bg-ok text-bg" : d.isToday ? "border-2 border-accent text-fg" : "border border-field-border text-muted"
              }`}
              aria-label={`${d.date}${d.practised ? ", practised" : ""}${d.isToday ? ", today" : ""}`}
            >
              {d.practised ? "✓" : d.label}
            </span>
          </li>
        ))}
      </ol>

      {p.totalSessions === 0 ? (
        <p className="text-sm text-muted">
          No sessions saved yet. Finish a plan below and tap Save session to start counting.
        </p>
      ) : (
        recentSongs.length > 0 && (
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-semibold text-muted">Recently practised</h3>
            <ul className="flex flex-wrap gap-2">
              {recentSongs.map((s) => (
                <li key={s.id}>
                  <Link href={`/repertoire/${s.id}`} className="chip">{s.title}</Link>
                </li>
              ))}
            </ul>
          </div>
        )
      )}
    </section>
  )
}
