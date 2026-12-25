import { Suspense } from "react"
import { BackLink } from "@/components/back-link"
import { getAddSongData } from "@/lib/data"
import { AddSong } from "./add-song"

export const metadata = { title: "Add song" }

// Free AI models can be slow: give screenshot reading up to 2 minutes.
export const maxDuration = 120

export default function AddSongPage() {
  return (
    <main className="flex flex-col gap-4">
      <BackLink href="/repertoire" label="Songs" />
      <h1 className="text-3xl font-bold tracking-tight">Add song</h1>
      <Suspense fallback={<div className="card h-48 animate-pulse" />}>
        <Content />
      </Suspense>
    </main>
  )
}

async function Content() {
  const { families, songs } = await getAddSongData()
  return <AddSong families={families} existing={songs} />
}
