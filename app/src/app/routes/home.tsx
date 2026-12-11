import { motion, useReducedMotion } from "motion/react"
import { ArrowRight, CircleAlert, Clock, ListChecks, RefreshCw, RotateCcw, Zap } from "lucide-react"
import type { ReactNode } from "react"
import { Link, useNavigate } from "react-router"

import { PublicShell } from "@/components/layout/public-shell"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useQuiz } from "@/hooks/use-quiz"
import { useQuizFlow } from "@/hooks/use-quiz-flow"
import { cn } from "@/lib/utils"

const HIGHLIGHTS: { icon: ReactNode; label: string }[] = [
  { icon: <ListChecks className="size-5" aria-hidden="true" />, label: "10 perguntas" },
  { icon: <Clock className="size-5" aria-hidden="true" />, label: "~2 minutos" },
  { icon: <Zap className="size-5" aria-hidden="true" />, label: "Resultado na hora" },
]

const CTA_CLASS = "h-12 w-full text-base sm:w-auto"

/** Entrance animation: fade + short slide-up; the slide is dropped when reduced motion is requested. */
function useFadeUp() {
  const reduceMotion = useReducedMotion()
  return (delay: number) => ({
    initial: { opacity: 0, y: reduceMotion ? 0 : 16 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4, delay, ease: "easeOut" as const },
  })
}

export function HomePage() {
  const navigate = useNavigate()
  const quizQuery = useQuiz()
  const quiz = quizQuery.data
  const { answers, reset } = useQuizFlow(quiz?.questions)
  const fadeUp = useFadeUp()

  const hasProgress = Object.keys(answers).length > 0

  function handleRestart() {
    reset()
    navigate("/quiz")
  }

  return (
    <PublicShell>
      <section className="flex flex-1 flex-col justify-center gap-8 py-8 sm:py-12">
        <motion.div {...fadeUp(0)}>
          <span className="inline-flex items-center rounded-2xl bg-amber-100 px-3 py-1 text-xs font-medium text-amber-900">
            Diagnóstico gratuito
          </span>
        </motion.div>

        {quizQuery.isPending && (
          <div className="flex flex-col gap-4" role="status" aria-label="Carregando quiz">
            <Skeleton className="h-10 w-4/5" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-3/5" />
            <Skeleton className="mt-4 h-24 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        )}

        {quizQuery.isError && (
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
        )}

        {quiz && (
          <>
            <motion.div {...fadeUp(0.05)} className="flex flex-col gap-4">
              <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl md:text-5xl">
                {quiz.title}
              </h1>
              {quiz.description && (
                <p className="text-base text-muted-foreground sm:text-lg">{quiz.description}</p>
              )}
            </motion.div>

            <motion.ul {...fadeUp(0.15)} className="grid gap-3 sm:grid-cols-3">
              {HIGHLIGHTS.map((item) => (
                <li key={item.label}>
                  <Card size="sm" className="h-full">
                    <CardContent className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                        {item.icon}
                      </span>
                      <span className="text-sm font-medium">{item.label}</span>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </motion.ul>

            <motion.div {...fadeUp(0.25)} className="flex flex-col gap-3 sm:flex-row">
              {hasProgress ? (
                <>
                  <Link to="/quiz" className={cn(buttonVariants({ size: "lg" }), CTA_CLASS)}>
                    Continuar de onde parei
                    <ArrowRight aria-hidden="true" />
                  </Link>
                  <Button
                    variant="outline"
                    size="lg"
                    className="h-12 w-full text-base sm:w-auto"
                    onClick={handleRestart}
                  >
                    <RotateCcw aria-hidden="true" />
                    Recomeçar
                  </Button>
                </>
              ) : (
                <Link to="/quiz" className={cn(buttonVariants({ size: "lg" }), CTA_CLASS)}>
                  Começar
                  <ArrowRight aria-hidden="true" />
                </Link>
              )}
            </motion.div>
          </>
        )}
      </section>
    </PublicShell>
  )
}
