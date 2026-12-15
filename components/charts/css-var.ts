/** Read a design token at runtime. SVG presentation attributes can't use var(), so charts resolve tokens here. */
export function cssVar(name: string, fallback = "currentColor"): string {
  if (typeof window === "undefined") return fallback
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
}
