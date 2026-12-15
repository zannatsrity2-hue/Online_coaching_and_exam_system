import { Atom, BookOpen, Calculator, FlaskConical, Leaf, Monitor, Sigma, type LucideIcon } from "lucide-react"

const ICONS: Record<string, LucideIcon> = {
  atom: Atom,
  "flask-conical": FlaskConical,
  leaf: Leaf,
  sigma: Sigma,
  calculator: Calculator,
  monitor: Monitor,
}

/** Maps a subject's `icon` name (from the API) to a lucide icon. Unknown names get a book. */
export function SubjectIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? BookOpen
  return <Icon aria-hidden="true" className={className} />
}
