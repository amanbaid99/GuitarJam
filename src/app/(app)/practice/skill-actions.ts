"use server"

import { refresh } from "next/cache"
import { z } from "zod"
import { requireUser } from "@/lib/auth"
import { SKILL_LEVELS } from "@/lib/domain"
import { createClient } from "@/lib/neon/server"

export type ActionResult = { ok: true } | { ok: false; error: string }

/** Where you are with a skill: not started, to check, learning or comfortable. */
export async function setSkillLevel(id: string, level: string): Promise<ActionResult> {
  await requireUser()
  const parsed = z.object({ id: z.uuid(), level: z.enum(SKILL_LEVELS) }).safeParse({ id, level })
  if (!parsed.success) return { ok: false, error: "Unknown skill or level." }
  const db = await createClient()
  const { error } = await db.from("skills").update({ level: parsed.data.level }).eq("id", parsed.data.id)
  if (error) return { ok: false, error: error.message }
  refresh()
  return { ok: true }
}

/** The one skill practice plans work on. Picking it again clears the focus. */
export async function setFocusSkill(id: string, focus: boolean): Promise<ActionResult> {
  await requireUser()
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Unknown skill." }
  const db = await createClient()
  const cleared = await db.from("skills").update({ is_focus: false }).eq("is_focus", true)
  if (cleared.error) return { ok: false, error: cleared.error.message }
  if (focus) {
    const { error } = await db.from("skills").update({ is_focus: true }).eq("id", id)
    if (error) return { ok: false, error: error.message }
  }
  refresh()
  return { ok: true }
}
