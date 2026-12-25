import { parseChord } from "./chords"
import { mod12 } from "./notes"

/**
 * Chord diagrams. Frets run low E to high e; -1 is a muted string, 0 open.
 * Common open shapes come first; anything else uses the movable E-shape or
 * A-shape barre, whichever sits lower on the neck.
 */
export type ChordShape = {
  name: string
  frets: number[]
  /** A finger laid across several strings at one fret. */
  barre: { fret: number; from: number; to: number } | null
  /** Set when the diagram is a simpler version of what is written. */
  simplified: string | null
}

/** Chord types the library knows, after the suffix is normalised. */
export type ShapeType = "" | "m" | "7" | "m7" | "maj7" | "sus2" | "sus4" | "add9" | "5" | "dim"

const STRING_PCS = [4, 9, 2, 7, 11, 4] // E A D G B E

// Open shapes by "root pitch class:type", plus a few slash chords by "root/bass".
const OPEN: Record<string, string> = {
  "0:": "x32010", "0:maj7": "x32000", "0:7": "x32310", "0:add9": "x32033",
  "2:": "xx0232", "2:m": "xx0231", "2:7": "xx0212", "2:maj7": "xx0222", "2:m7": "xx0211",
  "2:sus2": "xx0230", "2:sus4": "xx0233",
  "4:": "022100", "4:m": "022000", "4:7": "020100", "4:m7": "022030", "4:maj7": "021100",
  "4:sus4": "022200", "4:5": "022xxx",
  "5:maj7": "xx3210",
  "7:": "320003", "7:7": "320001", "7:maj7": "320002",
  "9:": "x02220", "9:m": "x02210", "9:7": "x02020", "9:m7": "x02010", "9:maj7": "x02120",
  "9:sus2": "x02200", "9:sus4": "x02230", "9:5": "x022xx", "9:add9": "x02420",
  "11:7": "x21202",
  "7/11": "x20003", // G/B
  "2/6": "200232", // D/F#
  "0/7": "332010", // C/G
  "0/4": "032010", // C/E
  "9/7": "302210", // Am/G
}
const OPEN_SLASH_MINOR = new Set(["9/7"])

// Movable shapes as offsets from the root fret; null is a muted string.
type Offsets = (number | null)[]
const E_SHAPE: Partial<Record<ShapeType, Offsets>> = {
  "": [0, 2, 2, 1, 0, 0],
  m: [0, 2, 2, 0, 0, 0],
  "7": [0, 2, 0, 1, 0, 0],
  m7: [0, 2, 0, 0, 0, 0],
  maj7: [0, null, 1, 1, 0, null],
  sus4: [0, 2, 2, 2, 0, 0],
  "5": [0, 2, 2, null, null, null],
}
const A_SHAPE: Partial<Record<ShapeType, Offsets>> = {
  "": [null, 0, 2, 2, 2, 0],
  m: [null, 0, 2, 2, 1, 0],
  "7": [null, 0, 2, 0, 2, 0],
  m7: [null, 0, 2, 0, 1, 0],
  maj7: [null, 0, 2, 1, 2, 0],
  sus2: [null, 0, 2, 2, 0, 0],
  sus4: [null, 0, 2, 2, 3, 0],
  add9: [null, 0, 2, 4, 0, 0],
  "5": [null, 0, 2, 2, null, null],
  dim: [null, 0, 1, 2, 1, null],
}

/** Intervals above the root that each type is made of, for the tests. */
export const TYPE_NOTES: Record<ShapeType, number[]> = {
  "": [0, 4, 7], m: [0, 3, 7], "7": [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11],
  sus2: [0, 2, 7], sus4: [0, 5, 7], add9: [0, 2, 4, 7], "5": [0, 7], dim: [0, 3, 6],
}

/** "min7" -> "m7", "M7" -> "maj7", "sus" -> "sus4"; anything else is simplified to its triad. */
export function shapeType(suffix: string, quality: string): { type: ShapeType; exact: boolean } {
  const s = suffix.replace(/^min(?!or)/, "m")
  const known: Record<string, ShapeType> = {
    "": "", maj: "", m: "m", "7": "7", m7: "m7", maj7: "maj7", M7: "maj7",
    sus2: "sus2", sus4: "sus4", sus: "sus4", add9: "add9", add2: "add9", "5": "5", dim: "dim", "°": "dim",
  }
  if (s in known) return { type: known[s], exact: true }
  if (quality === "minor") return { type: /7/.test(s) ? "m7" : "m", exact: false }
  if (quality === "dim") return { type: "dim", exact: false }
  if (quality === "sus") return { type: "sus4", exact: false }
  return { type: /^7|^9|^11|^13/.test(s) ? "7" : "", exact: false }
}

function parseFrets(text: string): number[] {
  return [...text].map((c) => (c === "x" ? -1 : Number(c)))
}

function fromOffsets(rootFret: number, offsets: Offsets): number[] {
  return offsets.map((o) => (o === null ? -1 : rootFret + o))
}

/** The barre for a movable shape: the root fret, across the strings that use it. */
function barreOf(frets: number[]): ChordShape["barre"] {
  const played = frets.map((f, i) => ({ f, i })).filter((x) => x.f >= 0)
  const low = Math.min(...played.map((x) => x.f))
  if (low <= 0) return null
  const at = played.filter((x) => x.f === low)
  if (at.length < 2) return null
  return { fret: low, from: at[0].i, to: at[at.length - 1].i }
}

/** A diagram for a chord name, or null when it is not a chord. */
export function chordShape(name: string): ChordShape | null {
  const chord = parseChord(name)
  if (!chord) return null
  const { type, exact } = shapeType(chord.suffix, chord.quality)
  let simplified: string | null = exact ? null : "simpler shape"

  if (chord.bass !== null && chord.bass !== chord.root) {
    const slashKey = `${chord.root}/${chord.bass}`
    const slashMatchesQuality = OPEN_SLASH_MINOR.has(slashKey) === (type === "m" || type === "m7")
    if (OPEN[slashKey] && slashMatchesQuality && (type === "" || type === "m")) {
      return { name, frets: parseFrets(OPEN[slashKey]), barre: null, simplified }
    }
    simplified = "without the bass note"
  }

  const open = OPEN[`${chord.root}:${type}`]
  if (open) return { name, frets: parseFrets(open), barre: null, simplified }

  const candidates: number[][] = []
  const e = E_SHAPE[type]
  const a = A_SHAPE[type]
  // A root fret of 0 makes the shape an open chord, played with no barre.
  if (e) candidates.push(fromOffsets(mod12(chord.root - 4), e))
  if (a) candidates.push(fromOffsets(mod12(chord.root - 9), a))
  if (!candidates.length) return null
  const lowest = (frets: number[]) => Math.max(...frets)
  const frets = candidates.sort((x, y) => lowest(x) - lowest(y))[0]
  return { name, frets, barre: barreOf(frets), simplified }
}

/** Pitch classes a shape sounds, for checking shapes against their chord. */
export function shapeNotes(frets: number[]): Set<number> {
  return new Set(frets.flatMap((f, i) => (f < 0 ? [] : [mod12(STRING_PCS[i] + f)])))
}
