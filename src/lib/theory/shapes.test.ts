import { describe, expect, it } from "vitest"
import { SHARP_NAMES, mod12 } from "./notes"
import { TYPE_NOTES, chordShape, shapeNotes, type ShapeType } from "./shapes"

const TYPES = Object.keys(TYPE_NOTES) as ShapeType[]

describe("chordShape", () => {
  for (const [root, rootName] of SHARP_NAMES.entries()) {
    for (const type of TYPES) {
      const name = `${rootName}${type}`
      it(`${name} sounds only notes of the chord, root included`, () => {
        const shape = chordShape(name)
        expect(shape, name).not.toBeNull()
        const chord = new Set(TYPE_NOTES[type].map((i) => mod12(root + i)))
        const notes = shapeNotes(shape!.frets)
        for (const n of notes) expect(chord.has(n), `${name} has stray note ${n}`).toBe(true)
        expect(notes.has(root)).toBe(true)
        expect(shape!.frets).toHaveLength(6)
        expect(Math.max(...shape!.frets)).toBeLessThanOrEqual(15)
        expect(shape!.simplified).toBeNull()
      })
    }
  }

  it("uses the familiar open shapes", () => {
    expect(chordShape("G")!.frets).toEqual([3, 2, 0, 0, 0, 3])
    expect(chordShape("Em")!.frets).toEqual([0, 2, 2, 0, 0, 0])
    expect(chordShape("Cadd9")!.frets).toEqual([-1, 3, 2, 0, 3, 3])
  })

  it("barres F and Bm at the lowest position", () => {
    expect(chordShape("F")).toMatchObject({ frets: [1, 3, 3, 2, 1, 1], barre: { fret: 1, from: 0, to: 5 } })
    expect(chordShape("Bm")).toMatchObject({ frets: [-1, 2, 4, 4, 3, 2], barre: { fret: 2, from: 1, to: 5 } })
  })

  it("knows common slash chords and simplifies the rest", () => {
    expect(chordShape("D/F#")!.frets).toEqual([2, 0, 0, 2, 3, 2])
    expect(chordShape("G/B")!.frets).toEqual([-1, 2, 0, 0, 0, 3])
    const fc = chordShape("F/C")!
    expect(fc.simplified).toBe("without the bass note")
    expect(shapeNotes(fc.frets)).toEqual(new Set([5, 9, 0]))
  })

  it("reads written variants and simplifies unknown extensions", () => {
    expect(chordShape("Amin7")!.frets).toEqual(chordShape("Am7")!.frets)
    expect(chordShape("Dsus")!.frets).toEqual(chordShape("Dsus4")!.frets)
    expect(chordShape("Bb")!.frets).toEqual([-1, 1, 3, 3, 3, 1])
    expect(chordShape("G9")).toMatchObject({ simplified: "simpler shape" })
    expect(chordShape("Chorus")).toBeNull()
  })
})
