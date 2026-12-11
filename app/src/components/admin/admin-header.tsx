import { NavLink, useNavigate } from "react-router"

import { Button } from "@/components/ui/button"
import { useLogout, useMe } from "@/hooks/use-auth"
import { cn } from "@/lib/utils"

const NAV_ITEMS = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/leads", label: "Leads", end: false },
] as const

/** Sticky admin header: brand, section navigation, admin name and logout. */
export function AdminHeader() {
  const navigate = useNavigate()
  const logout = useLogout()
  const me = useMe()
  const adminName = me.data?.admin.name

  function handleLogout() {
    logout()
    navigate("/admin/login", { replace: true })
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <span className="text-base font-semibold">Quizzle Admin</span>

        <nav
          aria-label="Navegação do admin"
          className="order-last flex w-full gap-1 overflow-x-auto md:order-none md:w-auto"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "inline-flex min-h-11 shrink-0 items-center rounded-xl px-3 text-sm font-medium transition-colors md:min-h-8",
                  isActive
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          {adminName ? (
            <span className="hidden text-sm text-muted-foreground sm:inline">{adminName}</span>
          ) : null}
          <Button variant="outline" size="sm" className="min-h-11 md:min-h-8" onClick={handleLogout}>
            Sair
          </Button>
        </div>
      </div>
    </header>
  )
}
