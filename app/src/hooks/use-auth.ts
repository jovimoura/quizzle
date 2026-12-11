import { useCallback } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { SignInFormOutput } from "@/contracts/auth"
import { clearToken, getToken, setToken } from "@/lib/auth-storage"
import { getMe, signIn } from "@/services/auth.service"
import { queryKeys } from "@/hooks/query-keys"

/** Current admin (`GET /auth/me`). Only runs when a token is stored. */
export function useMe() {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: () => getMe(),
    enabled: Boolean(getToken()),
    retry: false,
    staleTime: 5 * 60 * 1000,
  })
}

/** `POST /auth/signin`. Stores the token and seeds the `me` query. */
export function useSignIn() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: SignInFormOutput) => signIn(input),
    onSuccess: (response) => {
      setToken(response.accessToken)
      queryClient.setQueryData(queryKeys.me, { admin: response.admin })
    },
  })
}

/** Returns a function that clears the token and the whole query cache. */
export function useLogout(): () => void {
  const queryClient = useQueryClient()

  return useCallback(() => {
    clearToken()
    queryClient.clear()
  }, [queryClient])
}
