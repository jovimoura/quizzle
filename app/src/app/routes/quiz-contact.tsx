import { CircleAlert, RefreshCw } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import { Navigate } from "react-router"

import { LeadForm } from "@/components/quiz/lead-form"
import { PublicShell } from "@/components/layout/public-shell"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useQuiz } from "@/hooks/use-quiz"
import { useQuizFlow } from "@/hooks/use-quiz-flow"

const ENTER_OFFSET_PX = 16

export function QuizContactPage() {
  const quizQuery = useQuiz()
  const flow = useQuizFlow(quizQuery.data?.questions)
  const reduceMotion = useReducedMotion()

  if (quizQuery.isPending) {
    return (
      <PublicShell>
        <div role="status" aria-label="Carregando formulário" className="flex flex-1 flex-col gap-6 pt-6">
          <Skeleton className="h-8 w-3/5" />
          <Skeleton className="h-4 w-4/5" />
          <Card>
            <CardContent className="flex flex-col gap-5">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </CardContent>
          </Card>
        </div>
      </PublicShell>
    )
  }

  if (quizQuery.isError) {
    return (
      <PublicShell>
        <div className="flex flex-1 flex-col justify-center pt-6">
          <Card>
            <CardContent className="flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <CircleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
                <div className="flex flex-col gap-1">
                  <p className="font-medium">Não foi possível carregar o quiz.</p>
                  <p className="text-sm text-muted-foreground">
                    Verifique sua conexão e tente novamente.
                  </p>
                </div>
              </div>
              <Button
                size="lg"
                className="h-12 w-full"
                onClick={() => quizQuery.refetch()}
                disabled={quizQuery.isFetching}
              >
                <RefreshCw aria-hidden="true" />
                Tentar novamente
              </Button>
            </CardContent>
          </Card>
        </div>
      </PublicShell>
    )
  }

  if (!flow.isComplete()) {
    return <Navigate to="/quiz" replace />
  }

  return (
    <PublicShell>
      <motion.div
        className="flex flex-1 flex-col gap-6 pt-6"
        initial={reduceMotion ? false : { opacity: 0, y: ENTER_OFFSET_PX }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      >
        <header className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Falta pouco!</h1>
          <p className="text-muted-foreground">
            Deixe seus dados para ver seu diagnóstico personalizado.
          </p>
        </header>

        <Card>
          <CardContent>
            <LeadForm answers={flow.toAnswersPayload()} />
          </CardContent>
        </Card>
      </motion.div>
    </PublicShell>
  )
}
