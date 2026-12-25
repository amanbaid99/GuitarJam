"use client"

import { useState, useTransition } from "react"
import { LANGUAGE_LABEL, SONG_LANGUAGES, type SongLanguage } from "@/lib/song-languages"
import { isJamReady } from "@/lib/jam"
import { matchesFilters, NO_FILTERS, sortSongs, type Family, type Song } from "@/lib/songs"
import { tagSongs } from "./actions"
import { SongCard } from "./song-card"

type Filter = "all" | SongLanguage | "untagged"

// Three stages instead of four statuses: what you can play now, what you are on, what is next.
type Stage = "know" | "learning" | "to_learn"
const STAGES = [["know", "You know"], ["learning", "Learning"], ["to_learn", "To learn"]] as const
const STAGE_TONE: Record<Stage, string> = { know: "bg-ok/15 text-ok", learning: "bg-surface-2 text-fg", to_learn: "bg-surface text-muted" }
function stageOf(song: Song): Stage {
  return isJamReady(song) ? "know" : song.status === "learning" ? "learning" : "to_learn"
}
const FILTERS = [["all", "All"], ["hindi", "Hindi"], ["english", "English"]] as const

export function RepertoireView({ families, songs, initiallyTagging = false }: { families: Family[]; songs: Song[]; initiallyTagging?: boolean }) {
  const [language, setLanguage] = useState<Filter>("all")
  const [stage, setStage] = useState<Stage | null>(null)
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<"az" | "recent" | "key">("az")
  const [tagging, setTagging] = useState(initiallyTagging)
  const [selected, setSelected] = useState<string[]>([])
  const [message, setMessage] = useState("")
  const [pending, startTransition] = useTransition()

  const visible = songs.filter((song) =>
    (language === "all" || (language === "untagged" ? !song.language : song.language === language)) &&
    matchesFilters(song, { ...NO_FILTERS, query }) &&
    (!stage || stageOf(song) === stage),
  )
  const counts = STAGES.map(([id, label]) => ({ id, label, count: songs.filter((song) => stageOf(song) === id).length }))
  const groups = sortSongs(visible, families, sort)
  const untagged = songs.filter((song) => !song.language).length

  function stopTagging() {
    setTagging(false)
    setSelected([])
    setMessage("")
    if (language === "untagged") setLanguage("all")
  }

  function apply(next: SongLanguage | null) {
    setMessage("")
    startTransition(async () => {
      const result = await tagSongs(selected, next)
      if (!result.ok) { setMessage(result.error); return }
      setMessage(`Updated ${selected.length} song${selected.length === 1 ? "" : "s"}.`)
      setSelected([])
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="Your songs by stage" className="grid grid-cols-3 gap-2">
        {counts.map((c) => (
          <button key={c.id} type="button" aria-pressed={stage === c.id} onClick={() => setStage(stage === c.id ? null : c.id)}
            className={`flex min-h-16 flex-col items-start justify-center rounded-2xl border px-3 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              stage === c.id ? "border-accent" : "border-border"
            } ${STAGE_TONE[c.id]}`}>
            <span className="text-2xl leading-none font-bold tabular-nums">{c.count}</span>
            <span className="text-sm font-medium">{c.label}</span>
          </button>
        ))}
      </div>
      <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
        placeholder="Search title or artist" aria-label="Search songs" className="field" />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter songs">
        {FILTERS.map(([value, label]) => (
          <button type="button" key={value} onClick={() => setLanguage(value)} aria-pressed={language === value}
            className="chip">{label}</button>
        ))}
        {tagging && <button type="button" onClick={() => setLanguage("untagged")} aria-pressed={language === "untagged"}
          className="chip">Untagged ({untagged})</button>}
      </div>
      {tagging ? (
        <section className="sticky top-2 z-10 card flex flex-col gap-3 bg-surface" aria-label="Tag songs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p>{selected.length ? `${selected.length} selected` : "Select songs to tag"}</p>
            <div className="flex gap-2">
              <button type="button" className="btn-ghost min-h-11 px-3 text-sm" disabled={pending || !visible.length}
                onClick={() => setSelected(visible.map((song) => song.id))}>Select all ({visible.length})</button>
              <button type="button" className="btn-ghost min-h-11 px-3 text-sm" disabled={pending} onClick={stopTagging}>Done</button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="flex min-h-11 items-center text-sm text-muted">Tag as</span>
            {SONG_LANGUAGES.map((item) => <button key={item} type="button" disabled={pending || !selected.length}
              onClick={() => apply(item)} className="btn-ghost min-h-11 px-3 text-sm">{LANGUAGE_LABEL[item]}</button>)}
            <button type="button" disabled={pending || !selected.length} onClick={() => apply(null)}
              className="btn-ghost min-h-11 px-3 text-sm">Clear tag</button>
          </div>
          <p role="status" className="text-sm text-muted">{pending ? "Saving tags…" : message}</p>
        </section>
      ) : (
        <div className="flex items-center justify-between gap-2 text-sm text-muted">
          <span>{visible.length} {visible.length === 1 ? "song" : "songs"}</span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setTagging(true)} className="btn-ghost min-h-11 px-3 text-sm">Select</button>
            <select aria-label="Sort songs" value={sort} onChange={(event) => setSort(event.target.value as typeof sort)}
              className="select">
              <option value="az">A to Z</option><option value="recent">Least played</option><option value="key">Playing key</option>
            </select>
          </div>
        </div>
      )}
      {!visible.length && <p className="card text-muted">No songs match. Try All, tap the highlighted stage to clear it, or clear your search.</p>}
      {groups.map((group) => (
        <section key={group.label ?? "songs"} className="flex flex-col gap-2">
          {group.label && <h2 className="px-1 text-sm font-semibold text-muted">{group.label}</h2>}
          <ul className="flex flex-col gap-2">
            {group.songs.map((song) => (
              <li key={song.id}>
                {tagging ? (
                  <label className="card flex min-h-14 cursor-pointer items-center gap-3 px-4 py-3">
                    <input type="checkbox" checked={selected.includes(song.id)} disabled={pending}
                      onChange={() => setSelected((current) => current.includes(song.id)
                        ? current.filter((id) => id !== song.id) : [...current, song.id])}
                      className="h-5 w-5 shrink-0 accent-[var(--accent)]" />
                    <span className="min-w-0 flex-1">{song.title}{song.artist && <small className="block text-muted">{song.artist}</small>}</span>
                    <small className="text-muted">{song.language ? LANGUAGE_LABEL[song.language] : "Untagged"}</small>
                  </label>
                ) : <SongCard song={song} />}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
