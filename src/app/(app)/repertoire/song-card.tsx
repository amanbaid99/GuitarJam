import { LANGUAGE_LABEL } from "@/lib/song-languages"
import Link from "next/link"
import type { SongStatus } from "@/lib/domain"
import { DIFFICULTY_LABEL, STATUS_LABEL, STYLE_LABEL, type Song } from "@/lib/songs"

/**
 * One look per status, used on song cards and the song page. Accent is kept
 * for actions, so status runs from outlined grey to solid green.
 */
export const STATUS_TONE: Record<SongStatus, string> = {
  want_to_learn: "border border-field-border text-muted",
  learning: "border border-transparent bg-surface-2 text-fg",
  can_play: "border border-transparent bg-ok/15 text-ok",
  polished: "border border-transparent bg-ok text-bg",
}

type Props = {
  song: Song
  /** Extra line under the title, e.g. the key when sorting by key. */
  detail?: string | null
}

/** One song in the list. Tap to open its page. */
export function SongCard({ song, detail }: Props) {
  const status = song.status as SongStatus
  const meta = [
    song.language && LANGUAGE_LABEL[song.language],
    song.difficulty && DIFFICULTY_LABEL[song.difficulty as keyof typeof DIFFICULTY_LABEL],
    song.style && STYLE_LABEL[song.style as keyof typeof STYLE_LABEL],
    song.key_capo,
  ].filter(Boolean)

  return (
    <Link href={`/repertoire/${song.id}`} className="card flex items-start gap-3 px-4 py-3 active:scale-[0.99]">
      <div className="min-w-0 flex-1">
        <h3 className="text-lg leading-snug font-semibold">{song.title}</h3>
        {song.artist && <p className="truncate text-sm text-muted">{song.artist}</p>}
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
          {detail ?? meta.join(" · ")}
          {song.lyrics && <span>· lyrics</span>}
          {song.needs_verify && (
            <span className="rounded-full bg-danger/15 px-2 py-0.5 font-medium text-danger">Check chords</span>
          )}
        </p>
      </div>
      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${STATUS_TONE[status]}`}>
        {STATUS_LABEL[status]}
      </span>
    </Link>
  )
}
