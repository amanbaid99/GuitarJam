"use client"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import { LyricsView } from "@/components/lyrics-view"
import { LANGUAGE_LABEL, SONG_LANGUAGES, type SongLanguage } from "@/lib/song-languages"
import { extractChords } from "@/lib/theory"
import { downloadSet } from "./download-set"
import { useWakeLock, type WakeState } from "@/lib/use-wake-lock"

export type DeckSong = {
  id: string
  title: string
  family: string | null
  /** How to play it: "Capo 4 · G shapes · sounds in B". */
  play: string | null
  chords: string | null
  /** Your lyrics, chords inline, already in your key. */
  lyrics: string | null
  hint: string | null
  capo?: number
  language?: SongLanguage | null
}

/** Each sentence on its own line, so "Verse: ..." and "Chorus: ..." start fresh. */
function forStage(chart: string): string {
  return chart.replace(/\.\s+(?=\S)/g, ".\n")
}

export function Deck({ title, songs, backHref, downloadable = false, onExit, jam = false }: {
  title: string
  songs: DeckSong[]
  backHref: string
  downloadable?: boolean
  onExit?: () => void
  jam?: boolean
}) {
  const scroller = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const wake = useWakeLock()
  const [compact, setCompact] = useState(false)
  const [large, setLarge] = useState(true)
  const [display, setDisplay] = useState(false)
  const wakeLabel = useWakeLabel(wake)

  const goTo = useCallback(
    (i: number) => {
      const el = scroller.current
      if (!el) return
      const next = Math.max(0, Math.min(songs.length - 1, i))
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      el.scrollTo({ left: next * el.clientWidth, behavior: still ? "auto" : "smooth" })
    },
    [songs.length],
  )

  // Track the current card from the scroll position (works for swipes and buttons).
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const onScroll = () => setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))
    el.addEventListener("scroll", onScroll, { passive: true })
    return () => el.removeEventListener("scroll", onScroll)
  }, [])

  // Arrow keys and page turner pedals (which usually send arrows or Page Up/Down).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("button, a, input, select, textarea")) return
      if (["ArrowRight", "PageDown", " "].includes(e.key)) {
        e.preventDefault()
        goTo(index + 1)
      } else if (["ArrowLeft", "PageUp"].includes(e.key)) {
        e.preventDefault()
        goTo(index - 1)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [goTo, index])

  if (songs.length === 0) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
        <p className="text-xl">No playable songs here yet.</p>
        <p className="text-muted">Songs marked Learning, Can play or Polished show up in Performance mode.</p>
        <Link href={backHref} className="btn-ghost">
          Back
        </Link>
      </main>
    )
  }

  const nextCapo = songs[index + 1]?.capo
  const capoChange = nextCapo !== undefined && nextCapo !== songs[index]?.capo

  return (
    <main className="fixed inset-0 flex flex-col bg-bg text-fg">
      <header
        className="flex items-center gap-2 px-3"
        style={{ paddingTop: "max(env(safe-area-inset-top), 0.5rem)" }}
      >
        <ExitButton onExit={onExit} backHref={backHref} label={jam ? "Exit jam" : "Exit performance mode"} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm text-muted">{title}</div>
          <div className="flex items-center gap-1.5 text-xs text-muted" aria-live="polite">
            <span
              aria-hidden="true"
              className={`h-2 w-2 shrink-0 rounded-full ${wake === "on" ? "bg-ok" : wakeLabel ? "bg-danger" : "bg-border"}`}
            />
            <span className="tabular-nums">{index + 1} / {songs.length}</span>
            {wakeLabel && <span>· {wakeLabel}</span>}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDisplay(!display)}
          aria-expanded={display}
          aria-controls="deck-display"
          aria-label="Display options"
          className="chip h-12 w-12 shrink-0 px-0 text-lg font-semibold aria-expanded:border-accent aria-expanded:text-accent"
        >
          Aa
        </button>
      </header>

      {display && (
        <div id="deck-display" className="flex flex-col gap-2 border-b border-border px-3 py-2">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Chart display">
            <button type="button" onClick={() => setCompact(!compact)} aria-pressed={compact} className="chip px-3">
              Chord cues
            </button>
            <button type="button" onClick={() => setLarge(!large)} aria-pressed={large} className="chip px-3">
              Large text
            </button>
            {downloadable && <button type="button" className="btn-ghost min-h-11 px-3 text-sm" onClick={() => downloadSet(title, songs)}>Save offline</button>}
          </div>
          {jam && songs.length > 1 && (
            <label className="flex items-center gap-2 text-sm text-muted">
              <span className="shrink-0">Jump to song</span>
              <select className="select min-w-0 flex-1"
                value={index} onChange={(event) => goTo(Number(event.target.value))}>
                {[...SONG_LANGUAGES, null].map((language) => {
                  const options = songs.flatMap((song, position) => (song.language ?? null) === language
                    ? [<option key={song.id} value={position}>{position + 1}. {song.title}</option>]
                    : [])
                  return options.length > 0 && <optgroup key={language ?? "untagged"} label={language ? LANGUAGE_LABEL[language] : "Untagged"}>{options}</optgroup>
                })}
              </select>
            </label>
          )}
        </div>
      )}
      <div
        ref={scroller}
        className="flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden [scrollbar-width:none]"
      >
        {songs.map((song, i) => {
          const cue = extractChords(song.chords ?? song.lyrics ?? "").join(" · ")
          return (
            <section
              key={song.id}
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${songs.length}: ${song.title}`}
              className="flex h-full w-full shrink-0 snap-center flex-col gap-5 overflow-y-auto px-6 pt-4 pb-8"
            >
              <div>
                <h1 className={`font-black leading-[1.05] tracking-tighter ${large ? "text-4xl sm:text-6xl" : "text-2xl sm:text-4xl"}`}>{song.title}</h1>
                <p className="mt-2 text-xl text-muted">
                  {[song.family, song.play].filter(Boolean).join(" · ")}
                </p>
              </div>
              {song.hint && <p className="text-2xl italic text-accent">&ldquo;{song.hint}&rdquo;</p>}
              {compact && <p className={`font-mono font-semibold ${large ? "text-3xl" : "text-xl"}`}>{cue || "No chord cues saved."}</p>}
              {!compact && song.chords && (
                <p
                  className={`font-mono leading-snug font-semibold whitespace-pre-wrap ${
                    !large ? "text-base" : song.lyrics ? "text-xl text-muted sm:text-2xl" : song.chords.length > 120 ? "text-2xl sm:text-4xl" : "text-3xl sm:text-5xl"
                  }`}
                >
                  {forStage(song.chords)}
                </p>
              )}
              {!compact && song.lyrics && <LyricsView text={song.lyrics} size={large ? "stage" : "md"} />}
              {!compact && !song.chords && !song.lyrics && <p className="text-2xl text-muted">No chords saved.</p>}
            </section>
          )
        })}
      </div>

      <nav
        className="grid grid-cols-2 gap-3 px-3 pt-2"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 0.75rem)" }}
        aria-label="Song navigation"
      >
        <button
          type="button"
          onClick={() => goTo(index - 1)}
          disabled={index === 0}
          className="btn-ghost min-h-16 text-lg disabled:opacity-30"
        >
          Previous
        </button>
        {index < songs.length - 1 ? (
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            className="btn-primary min-h-16 min-w-0 px-3"
          >
            <span className="flex min-w-0 flex-col items-center leading-tight">
              <span>Next</span>
              <span className="w-full truncate text-sm font-medium opacity-80">{songs[index + 1].title}</span>
              {capoChange && <span className="text-xs">{nextCapo ? `Move capo to ${nextCapo}` : "Remove capo"}</span>}
            </span>
          </button>
        ) : onExit ? (
          <button type="button" onClick={onExit} className="btn-ghost min-h-16 text-lg">
            {songs.length > 1 ? "End of set" : "Done"}
          </button>
        ) : (
          <Link href={backHref} className="btn-ghost min-h-16 text-lg">
            {songs.length > 1 ? "End of set" : "Done"}
          </Link>
        )}
      </nav>
    </main>
  )
}

/** The same close button in every mode: an X in the top corner. */
function ExitButton({ onExit, backHref, label }: { onExit?: () => void; backHref: string; label: string }) {
  const className = "flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-muted"
  const icon = (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
    </svg>
  )
  return onExit ? (
    <button type="button" onClick={onExit} aria-label={label} className={className}>{icon}</button>
  ) : (
    <Link href={backHref} aria-label={label} className={className}>{icon}</Link>
  )
}

/**
 * Words for the screen-awake state, since a coloured dot alone means nothing
 * on a phone. "Screen stays on" shows for a few seconds, then hides; a warning
 * stays up when the screen may sleep (after a moment, so it does not flash
 * while the lock is being taken).
 */
function useWakeLabel(wake: WakeState): string | null {
  const [label, setLabel] = useState<string | null>(null)
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = []
    if (wake === "on") {
      timers.push(setTimeout(() => setLabel("Screen stays on"), 0))
      timers.push(setTimeout(() => setLabel(null), 4000))
    } else {
      timers.push(setTimeout(() => setLabel("Screen may sleep"), wake === "unsupported" ? 0 : 1500))
    }
    return () => timers.forEach(clearTimeout)
  }, [wake])
  return label
}
