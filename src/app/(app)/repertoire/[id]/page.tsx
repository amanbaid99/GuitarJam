import { BackLink } from "@/components/back-link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { requireUser } from "@/lib/auth"
import { createClient } from "@/lib/neon/server"
import { playedChords } from "@/lib/song-view"
import { chordShape, extractChords } from "@/lib/theory"
import { SongDetail } from "./song-detail"
import { SongPractice } from "./song-practice"

export const metadata = { title: "Song" }

export default function SongPage({ params }: PageProps<"/repertoire/[id]">) {
  return (
    <main className="flex flex-col gap-4">
      <BackLink href="/repertoire" label="Songs" />
      <Suspense fallback={<div className="card h-72 animate-pulse" />}>
        <Song params={params} />
      </Suspense>
    </main>
  )
}

async function Song({ params }: { params: PageProps<"/repertoire/[id]">["params"] }) {
  const { id } = await params
  await requireUser()
  const supabase = await createClient()
  const [song, families, drills] = await Promise.all([
    supabase.from("songs").select("*").eq("id", id).maybeSingle(),
    supabase.from("families").select("*").order("position").order("created_at"),
    supabase
      .from("change_drills")
      .select("from_chord, to_chord, changes, created_at")
      .order("created_at", { ascending: false })
      .limit(200),
  ])
  if (song.error || !song.data) notFound()

  // Chords as you play them (your saved key and capo), only those with a diagram.
  const played = playedChords(song.data)
  const chords = played ? extractChords(played).filter((c) => chordShape(c)) : []

  return (
    <>
      <SongDetail song={song.data} families={families.data ?? []} />
      <SongPractice songId={song.data.id} targetBpm={song.data.target_bpm} chords={chords} drills={drills.data ?? []} />
    </>
  )
}
