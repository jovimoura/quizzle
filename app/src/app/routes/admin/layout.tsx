import { Outlet } from "react-router"

import { AdminHeader } from "@/components/admin/admin-header"

export function AdminLayout() {
  return (
    <div className="min-h-svh bg-background">
      <AdminHeader />
      <main className="mx-auto max-w-6xl p-4 md:p-6">
        <Outlet />
      </main>
    </div>
  )
}
