import { addDays, mondayOf } from "./dates"
import { WEEKLY_SESSION_TARGET } from "./domain"

export type SessionLite = { date: string; minutes: number }

export type Progress = {
  /** Minutes and sessions this week (Monday to Sunday). */
  weekMinutes: number
  weekSessions: number
  target: number
  /** Monday to Sunday of this week: did you practise that day? */
  days: { date: string; label: string; practised: boolean; isToday: boolean }[]
  /** Weeks in a row with at least one session, counting back from this week (or last, if this week is still empty). */
  weekStreak: number
  totalSessions: number
}

const LABELS = ["M", "T", "W", "T", "F", "S", "S"]

export function progressOf(sessions: SessionLite[], today: string): Progress {
  const monday = mondayOf(today)
  const thisWeek = sessions.filter((s) => s.date >= monday && s.date <= addDays(monday, 6))
  const dates = new Set(sessions.map((s) => s.date))
  const weeks = new Set(sessions.map((s) => mondayOf(s.date)))

  let cursor = weeks.has(monday) ? monday : addDays(monday, -7)
  let weekStreak = 0
  while (weeks.has(cursor)) {
    weekStreak++
    cursor = addDays(cursor, -7)
  }

  return {
    weekMinutes: thisWeek.reduce((sum, s) => sum + s.minutes, 0),
    weekSessions: thisWeek.length,
    target: WEEKLY_SESSION_TARGET,
    days: LABELS.map((label, i) => {
      const date = addDays(monday, i)
      return { date, label, practised: dates.has(date), isToday: date === today }
    }),
    weekStreak,
    totalSessions: sessions.length,
  }
}
