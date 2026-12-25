// Theme choices are per device (saved in this browser), applied before first paint.

export const BACKGROUNDS = [
  // Follows the phone's light or dark appearance: White by day, Black at night.
  { id: "system", label: "Match system", swatch: "linear-gradient(135deg, #ffffff 50%, #0d0f12 50%)", chrome: null },
  { id: "black", label: "Black", swatch: "#0d0f12", chrome: "#0d0f12" },
  { id: "white", label: "White", swatch: "#ffffff", chrome: "#ffffff" },
  { id: "beige", label: "Beige", swatch: "#f1e8d6", chrome: "#f1e8d6" },
] as const

// Swatches show the shade used on black; light backgrounds get a deeper shade for contrast.
export const ACCENTS = [
  { id: "amber", label: "Amber", swatch: "#f2a541" },
  { id: "teal", label: "Teal", swatch: "#2dd4bf" },
  { id: "rose", label: "Rose", swatch: "#fb7185" },
  { id: "violet", label: "Violet", swatch: "#a78bfa" },
  { id: "blue", label: "Blue", swatch: "#60a5fa" },
  { id: "green", label: "Green", swatch: "#4ade80" },
] as const

export type BackgroundId = (typeof BACKGROUNDS)[number]["id"]
/** The background actually painted: "system" resolves to black or white. */
export type PaintedBg = Exclude<BackgroundId, "system">
export type AccentId = (typeof ACCENTS)[number]["id"]

export const DEFAULT_BG: BackgroundId = "system"
export const DEFAULT_ACCENT: AccentId = "amber"

export const THEME_STORAGE_KEY = "myjamm-theme"

export type ThemeChoice = { bg: BackgroundId; accent: AccentId }

const CHROME = Object.fromEntries(BACKGROUNDS.flatMap((b) => (b.chrome ? [[b.id, b.chrome]] : []))) as Record<PaintedBg, string>
const DARK_QUERY = "(prefers-color-scheme: dark)"

export function paintedBg(bg: BackgroundId): PaintedBg {
  if (bg !== "system") return bg
  return window.matchMedia(DARK_QUERY).matches ? "black" : "white"
}

/**
 * Applies a theme to <html> and the status bar colour. data-bg-choice keeps what
 * was picked ("system"), data-bg what is painted. The status bar style is
 * "default", so iOS takes its colour from theme-color and picks readable text.
 */
export function applyTheme(choice: ThemeChoice) {
  const root = document.documentElement
  const bg = paintedBg(choice.bg)
  root.dataset.bgChoice = choice.bg
  root.dataset.bg = bg
  root.dataset.accent = choice.accent
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", CHROME[bg])
}

/**
 * Inline script for <head>: applies the saved theme before the page paints,
 * so there is no flash of the wrong colours. Must stay dependency free.
 */
export const THEME_INIT_SCRIPT = `(function(){
  var bgs=${JSON.stringify(BACKGROUNDS.map((b) => b.id))};
  var accents=${JSON.stringify(ACCENTS.map((a) => a.id))};
  var chrome=${JSON.stringify(CHROME)};
  var t={};
  try{t=JSON.parse(localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})||"{}")||{}}catch(e){}
  var choice=bgs.indexOf(t.bg)>=0?t.bg:${JSON.stringify(DEFAULT_BG)};
  var ac=accents.indexOf(t.accent)>=0?t.accent:${JSON.stringify(DEFAULT_ACCENT)};
  var r=document.documentElement;var mq=window.matchMedia(${JSON.stringify(DARK_QUERY)});
  function apply(){
    var c=r.dataset.bgChoice||choice;var bg=c==="system"?(mq.matches?"black":"white"):c;
    r.dataset.bgChoice=c;r.dataset.bg=bg;
    var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",chrome[bg]);
  }
  r.dataset.accent=ac;apply();
  document.addEventListener("DOMContentLoaded",apply);
  if(mq.addEventListener)mq.addEventListener("change",apply);
})();`

export function readTheme(): ThemeChoice {
  const root = document.documentElement
  const bg = (BACKGROUNDS.find((b) => b.id === root.dataset.bgChoice)?.id ?? DEFAULT_BG) as BackgroundId
  const accent = (ACCENTS.find((a) => a.id === root.dataset.accent)?.id ?? DEFAULT_ACCENT) as AccentId
  return { bg, accent }
}

export function saveTheme(choice: ThemeChoice) {
  applyTheme(choice)
  try {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(choice))
  } catch {
    // Private mode or storage blocked: the theme still applies for this visit.
  }
}
