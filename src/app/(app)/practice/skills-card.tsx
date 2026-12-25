import { requireUser } from "@/lib/auth"
import { createClient } from "@/lib/neon/server"
import { SkillsList } from "./skills-list"

/** Your skills ladder. The focus skill is what practice plans work on. */
export async function SkillsCard() {
  await requireUser()
  const db = await createClient()
  const { data, error } = await db.from("skills").select("id, area, name, level, is_focus").order("area").order("name")
  if (error || !data?.length) return null
  return <SkillsList skills={data} />
}
