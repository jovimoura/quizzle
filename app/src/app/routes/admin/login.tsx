import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Navigate, useLocation, useNavigate } from "react-router"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { signInFormSchema, type SignInFormOutput } from "@/contracts/auth"
import { useSignIn } from "@/hooks/use-auth"
import { getToken } from "@/lib/auth-storage"
import { ApiError } from "@/services/api-client"

const DEFAULT_REDIRECT = "/admin"
const INVALID_CREDENTIALS_MESSAGE = "E-mail ou senha inválidos."
const UNEXPECTED_ERROR_MESSAGE = "Erro inesperado. Tente novamente."

/** Reads the path the admin was trying to reach (set by `RequireAuth` in `location.state`). */
function getRedirectTarget(state: unknown): string {
  if (typeof state !== "object" || state === null || !("from" in state)) {
    return DEFAULT_REDIRECT
  }
  const from: unknown = state.from
  if (
    typeof from !== "object" ||
    from === null ||
    !("pathname" in from) ||
    typeof from.pathname !== "string"
  ) {
    return DEFAULT_REDIRECT
  }
  const search = "search" in from && typeof from.search === "string" ? from.search : ""
  return `${from.pathname}${search}`
}

function isUnauthorized(error: Error): boolean {
  return error instanceof ApiError && error.status === 401
}

export function AdminLoginPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const signIn = useSignIn()
  const form = useForm({
    resolver: zodResolver(signInFormSchema),
    mode: "onTouched",
    defaultValues: { email: "", password: "" },
  })
  const { errors } = form.formState

  // `isSuccess` keeps this page mounted until the post-sign-in navigation runs.
  if (getToken() && !signIn.isSuccess) {
    return <Navigate to={DEFAULT_REDIRECT} replace />
  }

  const invalidCredentials = signIn.error !== null && isUnauthorized(signIn.error)

  function onSubmit(values: SignInFormOutput) {
    signIn.mutate(values, {
      onSuccess: () => {
        navigate(getRedirectTarget(location.state), { replace: true })
      },
      onError: (error) => {
        if (isUnauthorized(error)) return
        toast.error(error instanceof ApiError ? error.message : UNEXPECTED_ERROR_MESSAGE)
      },
    })
  }

  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-lg">Área administrativa</CardTitle>
          <CardDescription>Entre com seu e-mail e senha para continuar.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            noValidate
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                className="h-11"
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={errors.email ? "email-error" : undefined}
                {...form.register("email")}
              />
              {errors.email ? (
                <p id="email-error" className="text-sm text-destructive">
                  {errors.email.message}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                className="h-11"
                aria-invalid={errors.password ? true : undefined}
                aria-describedby={errors.password ? "password-error" : undefined}
                {...form.register("password")}
              />
              {errors.password ? (
                <p id="password-error" className="text-sm text-destructive">
                  {errors.password.message}
                </p>
              ) : null}
            </div>

            {invalidCredentials ? (
              <p role="alert" className="text-sm text-destructive">
                {INVALID_CREDENTIALS_MESSAGE}
              </p>
            ) : null}

            <Button type="submit" className="h-11 w-full" disabled={signIn.isPending}>
              {signIn.isPending ? "Entrando..." : "Entrar"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
