"use client"

import { useOptimistic, useState, useTransition } from "react"
import { SKILL_AREAS, SKILL_LEVELS, type SkillLevel } from "@/lib/domain"
import { setFocusSkill, setSkillLevel } from "./skill-actions"

type Skill = { id: string; area: string; name: string; level: string; is_focus: boolean }

const LEVEL_LABEL: Record<SkillLevel, string> = {
  not_started: "Not started",
  to_check: "To check",
  learning: "Learning",
  comfortable: "Comfortable",
}
const AREA_LABEL: Record<string, string> = {
  basics: "Basics", rhythm: "Rhythm", chords: "Chords", lead: "Lead", fingerstyle: "Fingerstyle", theory: "Theory",
}

export function SkillsList({ skills }: { skills: Skill[] }) {
  const [list, apply] = useOptimistic(skills, (current, change: { id: string; level?: string; focus?: boolean }) =>
    current.map((s) => {
      if (change.focus !== undefined) return { ...s, is_focus: change.focus && s.id === change.id }
      return s.id === change.id && change.level ? { ...s, level: change.level } : s
    }),
  )
  const [error, setError] = useState<string | null>(null)
  const [, startTransition] = useTransition()
  const focus = list.find((s) => s.is_focus)
  const comfortable = list.filter((s) => s.level === "comfortable").length
  const areas = [...SKILL_AREAS, ...new Set(list.map((s) => s.area).filter((a) => !SKILL_AREAS.includes(a as never)))]

  function run(change: { id: string; level?: string; focus?: boolean }, action: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null)
    startTransition(async () => {
      apply(change)
      const res = await action()
      if (!res.ok) setError(res.error ?? "Could not save.")
    })
  }

  return (
    <details className="card">
      <summary className="cursor-pointer">
        <span className="font-semibold">Skills</span>
        <span className="block text-sm text-muted">
          {comfortable} of {list.length} comfortable{focus ? ` · focus: ${focus.name}` : " · no focus set"}
        </span>
      </summary>
      <p className="mt-3 text-sm text-muted">Practice plans work on your focus skill. Pick one, and move skills along as they get easier.</p>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
      <div className="mt-3 flex flex-col gap-4">
        {areas.map((area) => {
          const inArea = list.filter((s) => s.area === area)
          if (!inArea.length) return null
          return (
            <section key={area} aria-label={AREA_LABEL[area] ?? area} className="flex flex-col gap-1">
              <h3 className="text-sm font-semibold text-muted">{AREA_LABEL[area] ?? area}</h3>
              <ul className="flex flex-col divide-y divide-border">
                {inArea.map((s) => (
                  <li key={s.id} className="flex min-h-14 items-center gap-2 py-1">
                    <button
                      type="button"
                      aria-pressed={s.is_focus}
                      aria-label={s.is_focus ? `${s.name} is your focus. Tap to clear` : `Make ${s.name} your focus`}
                      onClick={() => run({ id: s.id, focus: !s.is_focus }, () => setFocusSkill(s.id, !s.is_focus))}
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xl focus-visible:outline-2 focus-visible:outline-accent ${s.is_focus ? "text-accent" : "text-muted"}`}
                    >
                      {s.is_focus ? "★" : "☆"}
                    </button>
                    <span className="min-w-0 flex-1 text-base">{s.name}</span>
                    <select
                      aria-label={`Level for ${s.name}`}
                      value={s.level}
                      onChange={(e) => run({ id: s.id, level: e.target.value }, () => setSkillLevel(s.id, e.target.value))}
                      className={`select shrink-0 text-sm ${s.level === "comfortable" ? "text-ok" : ""}`}
                    >
                      {SKILL_LEVELS.map((l) => <option key={l} value={l}>{LEVEL_LABEL[l]}</option>)}
                    </select>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </details>
  )
}
