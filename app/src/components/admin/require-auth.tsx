import { useEffect, type ReactNode } from "react"
import { Navigate, useLocation, useNavigate } from "react-router"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useMe } from "@/hooks/use-auth"
import { getToken } from "@/lib/auth-storage"
import { ApiError, setUnauthorizedHandler } from "@/services/api-client"

const LOGIN_PATH = "/admin/login"
const UNEXPECTED_ERROR_MESSAGE = "Erro inesperado. Tente novamente."

interface RequireAuthProps {
  children: ReactNode
}

/** Guards admin routes: redirects to the login when there is no valid session. */
export function RequireAuth({ children }: RequireAuthProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const hasToken = Boolean(getToken())
  const me = useMe()

  // Any 401 from an authenticated request clears the token (api-client) and lands here.
  useEffect(() => {
    setUnauthorizedHandler(() => navigate(LOGIN_PATH, { replace: true }))
    return () => setUnauthorizedHandler(undefined)
  }, [navigate])

  if (!hasToken) {
    return <Navigate to={LOGIN_PATH} replace state={{ from: location }} />
  }

  if (me.isPending) {
    return <SessionLoading />
  }

  if (me.isError) {
    if (me.error instanceof ApiError && me.error.status === 401) {
      return <Navigate to={LOGIN_PATH} replace state={{ from: location }} />
    }

    const message = me.error instanceof ApiError ? me.error.message : UNEXPECTED_ERROR_MESSAGE

    return (
      <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
        <p role="alert" className="text-muted-foreground">
          Não foi possível verificar sua sessão. {message}
        </p>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => {
            void me.refetch()
          }}
        >
          Tentar novamente
        </Button>
      </main>
    )
  }

  return <>{children}</>
}

function SessionLoading() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-6">
      <div role="status" className="flex w-full max-w-sm flex-col gap-3">
        <span className="sr-only">Verificando sua sessão...</span>
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-64 w-full" />
      </div>
    </main>
  )
}
