import { describe, expect, it } from "vitest"
import { drillStats, tempoSteps } from "./practice-tools"

describe("tempoSteps", () => {
  it("climbs from 70% to full speed", () => {
    expect(tempoSteps(100).map((s) => s.bpm)).toEqual([70, 85, 100])
  })
  it("never goes below the metronome's slowest tempo", () => {
    expect(tempoSteps(50).map((s) => s.bpm)).toEqual([40, 43, 50])
  })
})

describe("drillStats", () => {
  const drills = [
    { from_chord: "G", to_chord: "C", changes: 20, created_at: "2026-12-01T10:00:00Z" },
    { from_chord: "C", to_chord: "G", changes: 31, created_at: "2026-12-10T10:00:00Z" },
    { from_chord: "G", to_chord: "C", changes: 27, created_at: "2026-12-20T10:00:00Z" },
    { from_chord: "Em", to_chord: "D", changes: 40, created_at: "2026-12-21T10:00:00Z" },
  ]
  it("counts a pair either way round, newest last in the history", () => {
    expect(drillStats(drills, "G", "C")).toEqual({ best: 31, last: 27, tries: 3, history: [20, 31, 27] })
  })
  it("is null for a pair never drilled", () => {
    expect(drillStats(drills, "A", "E")).toBeNull()
  })
})
