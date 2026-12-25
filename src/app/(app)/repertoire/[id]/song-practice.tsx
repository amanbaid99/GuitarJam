"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { ChordDiagram } from "@/components/chord-diagram"
import { drillStats, tempoSteps, type Drill } from "@/lib/practice-tools"
import { MetronomePanel, setMetronomeBpm } from "../../_today/metronome-panel"
import { saveChangeDrill, setTargetBpm } from "../actions"

type Props = {
  songId: string
  targetBpm: number | null
  /** Chords as you play them, in order of first appearance. */
  chords: string[]
  drills: Drill[]
}

/** Tools for learning this song: a tempo ladder and the one-minute chord change drill. */
export function SongPractice({ songId, targetBpm, chords, drills }: Props) {
  return (
    <section className="card flex flex-col gap-5" aria-label="Practise this song">
      <h2 className="text-lg font-semibold">Practise this song</h2>
      <TempoLadder songId={songId} targetBpm={targetBpm} />
      {chords.length >= 2 && <ChangeDrill songId={songId} chords={chords} drills={drills} />}
    </section>
  )
}

function TempoLadder({ songId, targetBpm }: { songId: string; targetBpm: number | null }) {
  const [editing, setEditing] = useState(targetBpm === null)
  const [value, setValue] = useState(targetBpm ? String(targetBpm) : "")
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function save() {
    const bpm = value.trim() ? Number(value) : null
    setError(null)
    startTransition(async () => {
      const res = await setTargetBpm(songId, bpm)
      if (res.ok) setEditing(false)
      else setError(res.error)
    })
  }

  if (editing || targetBpm === null) {
    return (
      <div className="flex flex-col gap-2">
        <label htmlFor="target-bpm" className="text-sm font-semibold">Song tempo</label>
        <p className="text-sm text-muted">The speed of the recording in BPM. Tap along with the song on the metronome to find it.</p>
        <div className="flex gap-2">
          <input
            id="target-bpm"
            inputMode="numeric"
            pattern="[0-9]*"
            value={value}
            onChange={(e) => setValue(e.target.value.replace(/\D/g, "").slice(0, 3))}
            placeholder="e.g. 96"
            className="field flex-1"
          />
          <button type="button" onClick={save} disabled={pending} className="btn-ghost">
            {pending ? "Saving…" : "Save"}
          </button>
        </div>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <details>
          <summary className="cursor-pointer py-2 text-sm font-medium">Find it with tap tempo</summary>
          <div className="mt-2"><MetronomePanel /></div>
        </details>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold">Tempo · target {targetBpm} BPM</h3>
        <button type="button" onClick={() => setEditing(true)} className="btn-ghost min-h-11 px-3 text-sm">Change</button>
      </div>
      <p className="text-sm text-muted">Start slow. When it feels clean three times in a row, move up a step.</p>
      <div className="grid grid-cols-3 gap-2">
        {tempoSteps(targetBpm).map((step) => (
          <button
            key={step.label}
            type="button"
            onClick={() => {
              setMetronomeBpm(step.bpm)
              setOpen(true)
            }}
            className="btn-ghost min-h-16 flex-col gap-0 px-2"
          >
            <span className="text-xl font-bold tabular-nums">{step.bpm}</span>
            <span className="text-xs text-muted">{step.label}</span>
          </button>
        ))}
      </div>
      {open && <MetronomePanel />}
    </div>
  )
}

type DrillRun = { phase: "ready" } | { phase: "running"; endsAt: number } | { phase: "count" }

function ChangeDrill({ songId, chords, drills }: { songId: string; chords: string[]; drills: Drill[] }) {
  const [from, setFrom] = useState(chords[0])
  const [to, setTo] = useState(chords[1])
  const [run, setRun] = useState<DrillRun>({ phase: "ready" })
  const [left, setLeft] = useState(60)
  const [count, setCount] = useState("")
  const [message, setMessage] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const audio = useRef<AudioContext | null>(null)
  const stats = drillStats(drills, from, to)

  useEffect(() => {
    if (run.phase !== "running") return
    const tick = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((run.endsAt - Date.now()) / 1000))
      setLeft(remaining)
      if (remaining === 0) {
        clearInterval(tick)
        beep(audio.current)
        navigator.vibrate?.(300)
        setRun({ phase: "count" })
      }
    }, 200)
    return () => clearInterval(tick)
  }, [run])

  useEffect(() => () => void audio.current?.close(), [])

  function start() {
    // Create the audio on the tap itself, or the phone blocks the end-of-minute beep.
    audio.current ??= new AudioContext()
    void audio.current.resume()
    setMessage(null)
    setCount("")
    setLeft(60)
    setRun({ phase: "running", endsAt: Date.now() + 60_000 })
  }

  function save() {
    const changes = Number(count)
    startTransition(async () => {
      const res = await saveChangeDrill({ song_id: songId, from_chord: from, to_chord: to, changes })
      if (!res.ok) {
        setMessage(res.error)
        return
      }
      setMessage(stats && changes > stats.best ? `New best: ${changes}!` : `Saved: ${changes} changes.`)
      setRun({ phase: "ready" })
    })
  }

  return (
    <div className="flex flex-col gap-3 border-t border-border pt-4">
      <div>
        <h3 className="text-sm font-semibold">One-minute changes</h3>
        <p className="text-sm text-muted">
          Switch between two chords for a minute and count every clean change. Do it daily and watch the number climb.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <ChordSelect label="From" value={from} chords={chords} onChange={setFrom} disabled={run.phase !== "ready"} />
        <ChordSelect label="To" value={to} chords={chords} onChange={setTo} disabled={run.phase !== "ready"} />
      </div>
      <div className="flex justify-center gap-6">
        <ChordDiagram name={from} />
        <ChordDiagram name={to} />
      </div>

      {stats && (
        <p className="text-sm">
          <span className="font-semibold">Best {stats.best}</span>
          <span className="text-muted"> · last {stats.last} · {stats.tries} {stats.tries === 1 ? "try" : "tries"}</span>
          {stats.history.length > 1 && <span className="block font-mono text-xs text-muted">{stats.history.join(" → ")}</span>}
        </p>
      )}

      {run.phase === "ready" && (
        <button type="button" onClick={start} disabled={from === to} className="btn-primary">
          {from === to ? "Pick two different chords" : "Start 1 minute"}
        </button>
      )}
      {run.phase === "running" && (
        <div className="flex flex-col items-center gap-2 rounded-2xl bg-bg p-4">
          <p className="text-6xl font-bold tabular-nums" aria-live="off">{left}</p>
          <p className="text-sm text-muted">{from} ⇄ {to}. Count in your head.</p>
          <button type="button" onClick={() => setRun({ phase: "ready" })} className="btn-ghost min-h-11 px-4 text-sm">Stop</button>
        </div>
      )}
      {run.phase === "count" && (
        <div className="flex flex-col gap-2">
          <label htmlFor="drill-count" className="text-sm font-semibold">Time! How many clean changes?</label>
          <div className="flex gap-2">
            <input
              id="drill-count"
              autoFocus
              inputMode="numeric"
              pattern="[0-9]*"
              value={count}
              onChange={(e) => setCount(e.target.value.replace(/\D/g, "").slice(0, 3))}
              className="field flex-1 text-2xl font-bold tabular-nums"
            />
            <button type="button" onClick={save} disabled={pending || count === ""} className="btn-primary">
              {pending ? "Saving…" : "Save"}
            </button>
          </div>
          <button type="button" onClick={() => setRun({ phase: "ready" })} className="btn-ghost">Skip</button>
        </div>
      )}
      {message && <p role="status" className="text-sm font-medium">{message}</p>}
    </div>
  )
}

function ChordSelect({ label, value, chords, onChange, disabled }: {
  label: string
  value: string
  chords: string[]
  onChange: (chord: string) => void
  disabled: boolean
}) {
  return (
    <label className="flex flex-col gap-1 text-sm text-muted">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} className="field font-mono">
        {chords.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
    </label>
  )
}

/** A short tone so you know the minute is up without looking. */
function beep(ctx: AudioContext | null) {
  if (!ctx) return
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.frequency.value = 880
  gain.gain.setValueAtTime(0.3, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6)
  osc.connect(gain).connect(ctx.destination)
  osc.start()
  osc.stop(ctx.currentTime + 0.6)
}
