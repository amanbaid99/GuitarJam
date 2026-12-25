import { BackLink } from "@/components/back-link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { requireUser } from "@/lib/auth"
import { createClient } from "@/lib/neon/server"
import { SongDetail } from "./song-detail"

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
  const [song, families] = await Promise.all([
    supabase.from("songs").select("*").eq("id", id).maybeSingle(),
    supabase.from("families").select("*").order("position").order("created_at"),
  ])
  if (song.error || !song.data) notFound()

  return <SongDetail song={song.data} families={families.data ?? []} />
}
