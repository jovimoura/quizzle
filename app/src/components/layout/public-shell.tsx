import type { ReactNode } from "react"
import { GraduationCap } from "lucide-react"
import { Link } from "react-router"

interface PublicShellProps {
  children: ReactNode
  headerRight?: ReactNode
}

/** Mobile-first layout for the public quiz flow: brand header, centered content column. */
export function PublicShell({ children, headerRight }: PublicShellProps) {
  return (
    <div className="flex min-h-svh flex-col bg-slate-50 bg-[radial-gradient(ellipse_at_top,_oklch(0.93_0.05_280)_0%,_transparent_60%)]">
      <header className="mx-auto flex w-full max-w-xl items-center justify-between gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2">
        <Link
          to="/"
          className="flex min-h-11 items-center gap-2 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
        >
          <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <GraduationCap className="size-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-semibold tracking-tight">Quizzle</span>
        </Link>
        {headerRight}
      </header>
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {children}
      </main>
    </div>
  )
}
