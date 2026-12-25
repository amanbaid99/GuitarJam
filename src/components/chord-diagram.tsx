import { chordShape, extractChords } from "@/lib/theory"

const STRINGS = 6
const FRETS = 5
const W = 84
const H = 104
const LEFT = 14
const TOP = 22
const GAP_X = (W - LEFT * 2) / (STRINGS - 1)
const GAP_Y = (H - TOP - 8) / FRETS

/** One chord as a fretboard grid: strings run down, frets across, dots where fingers go. */
export function ChordDiagram({ name }: { name: string }) {
  const shape = chordShape(name)
  if (!shape) return null
  const played = shape.frets.filter((f) => f > 0)
  const top = played.length && Math.max(...played) > FRETS ? Math.min(...played) : 1
  const x = (s: number) => LEFT + s * GAP_X
  const y = (f: number) => TOP + (f - top + 0.5) * GAP_Y
  const label = describe(shape.frets)

  return (
    <figure className="flex w-24 shrink-0 flex-col items-center gap-1">
      <figcaption className="font-mono text-base font-bold">{name}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full text-fg" role="img" aria-label={`${name}: ${label}`}>
        {top === 1 ? (
          <rect x={LEFT - 1} y={TOP - 3} width={W - LEFT * 2 + 2} height={3} className="fill-current" />
        ) : (
          <text x={2} y={TOP + GAP_Y * 0.65} className="fill-muted text-[9px]">{top}</text>
        )}
        {Array.from({ length: FRETS + 1 }, (_, i) => (
          <line key={`f${i}`} x1={LEFT} x2={W - LEFT} y1={TOP + i * GAP_Y} y2={TOP + i * GAP_Y} className="stroke-muted" strokeWidth={1} />
        ))}
        {Array.from({ length: STRINGS }, (_, s) => (
          <line key={`s${s}`} x1={x(s)} x2={x(s)} y1={TOP} y2={TOP + FRETS * GAP_Y} className="stroke-muted" strokeWidth={1} />
        ))}
        {shape.frets.map((f, s) =>
          f === -1 ? (
            <text key={`m${s}`} x={x(s)} y={TOP - 8} textAnchor="middle" className="fill-muted text-[10px]">×</text>
          ) : f === 0 ? (
            <circle key={`o${s}`} cx={x(s)} cy={TOP - 11} r={3.2} fill="none" className="stroke-muted" strokeWidth={1.2} />
          ) : null,
        )}
        {shape.barre && (
          <rect
            x={x(shape.barre.from) - 5}
            y={y(shape.barre.fret) - 5}
            width={x(shape.barre.to) - x(shape.barre.from) + 10}
            height={10}
            rx={5}
            className="fill-accent"
          />
        )}
        {shape.frets.map((f, s) =>
          f > 0 && !(shape.barre && f === shape.barre.fret && s >= shape.barre.from && s <= shape.barre.to) ? (
            <circle key={`d${s}`} cx={x(s)} cy={y(f)} r={5} className="fill-accent" />
          ) : null,
        )}
      </svg>
      {shape.simplified && <span className="text-center text-xs leading-tight text-muted">{shape.simplified}</span>}
    </figure>
  )
}

/** Every chord in a chart (or in bracketed lyrics), as a row of diagrams you can scroll. */
export function ChordDiagramRow({ text, label = "Chord shapes" }: { text: string; label?: string }) {
  const names = extractChords(text).filter((name) => chordShape(name))
  if (!names.length) return null
  return (
    <section aria-label={label} className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-muted">{label}</h3>
      <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
        {names.map((name) => <ChordDiagram key={name} name={name} />)}
      </div>
    </section>
  )
}

/** For screen readers: "x 3 2 0 1 0", low string first. */
function describe(frets: number[]): string {
  return `strings low to high ${frets.map((f) => (f < 0 ? "muted" : f === 0 ? "open" : `fret ${f}`)).join(", ")}`
}
