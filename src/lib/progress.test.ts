import { describe, expect, it } from "vitest"
import { progressOf } from "./progress"

// 2026-12-23 is a Wednesday; its week starts Monday 2026-12-21.
const today = "2026-12-23"

describe("progressOf", () => {
  it("is empty with no sessions", () => {
    const p = progressOf([], today)
    expect(p).toMatchObject({ weekMinutes: 0, weekSessions: 0, weekStreak: 0, totalSessions: 0 })
    expect(p.days.map((d) => d.date)).toEqual(["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"])
    expect(p.days[2].isToday).toBe(true)
  })

  it("adds up this week only and marks the days", () => {
    const p = progressOf([
      { date: "2026-12-21", minutes: 20 },
      { date: "2026-12-23", minutes: 15 },
      { date: "2026-12-20", minutes: 30 },
    ], today)
    expect(p.weekMinutes).toBe(35)
    expect(p.weekSessions).toBe(2)
    expect(p.days.filter((d) => d.practised).map((d) => d.label)).toEqual(["M", "W"])
  })

  it("counts weeks in a row, and keeps last week's streak alive early in a new week", () => {
    const sessions = [
      { date: "2026-12-15", minutes: 20 },
      { date: "2026-12-08", minutes: 20 },
      { date: "2026-11-24", minutes: 20 },
    ]
    expect(progressOf(sessions, today).weekStreak).toBe(2)
    expect(progressOf([...sessions, { date: "2026-12-22", minutes: 10 }], today).weekStreak).toBe(3)
  })
})
