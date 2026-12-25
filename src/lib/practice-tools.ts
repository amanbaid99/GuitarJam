import { MIN_BPM } from "./metronome"

/** Slow, getting there, full speed: 70%, 85% and 100% of the song's tempo. */
export function tempoSteps(target: number): { label: string; bpm: number }[] {
  const at = (share: number) => Math.max(MIN_BPM, Math.round(target * share))
  return [
    { label: "Slow", bpm: at(0.7) },
    { label: "Getting there", bpm: at(0.85) },
    { label: "Full speed", bpm: Math.max(MIN_BPM, target) },
  ]
}

export type Drill = { from_chord: string; to_chord: string; changes: number; created_at: string }

/** Best, last and number of tries for a pair of chords, either way round. */
export function drillStats(drills: Drill[], a: string, b: string) {
  const pair = drills
    .filter((d) => (d.from_chord === a && d.to_chord === b) || (d.from_chord === b && d.to_chord === a))
    .sort((x, y) => y.created_at.localeCompare(x.created_at))
  if (!pair.length) return null
  return {
    best: Math.max(...pair.map((d) => d.changes)),
    last: pair[0].changes,
    tries: pair.length,
    /** Oldest to newest, for a tiny trend line. */
    history: pair.slice(0, 8).reverse().map((d) => d.changes),
  }
}
