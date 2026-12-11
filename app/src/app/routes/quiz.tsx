import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion, useReducedMotion, type Variants } from "motion/react"
import { CircleAlert, RefreshCw } from "lucide-react"
import { useNavigate } from "react-router"

import { PublicShell } from "@/components/layout/public-shell"
import { QuestionCard } from "@/components/quiz/question-card"
import { QuizNav } from "@/components/quiz/quiz-nav"
import { QuizProgress } from "@/components/quiz/quiz-progress"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useQuiz } from "@/hooks/use-quiz"
import { useQuizFlow } from "@/hooks/use-quiz-flow"

type Direction = 1 | -1

const AUTO_ADVANCE_DELAY_MS = 350
const SLIDE_OFFSET_PX = 32

export function QuizPage() {
  const navigate = useNavigate()
  const quizQuery = useQuiz()
  const questions = quizQuery.data?.questions
  const flow = useQuizFlow(questions)
  const reduceMotion = useReducedMotion()

  const [direction, setDirection] = useState<Direction>(1)
  const advanceTimer = useRef<number | undefined>(undefined)
  // The timer fires after a delay, so it must read the flow from the latest committed render.
  const latestFlow = useRef(flow)

  useEffect(() => {
    latestFlow.current = flow
  })

  useEffect(() => {
    return () => window.clearTimeout(advanceTimer.current)
  }, [])

  function cancelAutoAdvance() {
    window.clearTimeout(advanceTimer.current)
    advanceTimer.current = undefined
  }

  if (quizQuery.isPending) {
    return (
      <PublicShell>
        <div role="status" aria-label="Carregando perguntas" className="flex flex-1 flex-col gap-6 pt-6">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-2 w-full" />
          <Card>
            <CardContent className="flex flex-col gap-4">
              <Skeleton className="h-7 w-4/5" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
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
                  <p className="font-medium">Não foi possível carregar as perguntas.</p>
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

  const total = questions?.length ?? 0
  const question = questions?.[flow.currentIndex]

  if (!questions || !question) {
    return (
      <PublicShell>
        <div className="flex flex-1 flex-col justify-center pt-6">
          <Card>
            <CardContent>
              <p className="text-center text-muted-foreground">Quiz indisponível no momento.</p>
            </CardContent>
          </Card>
        </div>
      </PublicShell>
    )
  }

  const questionId = question.id
  const isLast = flow.currentIndex === total - 1
  const canAdvance = flow.answers[questionId] !== undefined

  function handleSelect(optionId: string, viaKeyboard: boolean) {
    cancelAutoAdvance()
    flow.select(questionId, optionId)

    // No auto-advance on the last question, with reduced motion, or when browsing options with arrow keys.
    if (isLast || reduceMotion || viaKeyboard) return

    advanceTimer.current = window.setTimeout(() => {
      advanceTimer.current = undefined
      setDirection(1)
      latestFlow.current.next()
    }, AUTO_ADVANCE_DELAY_MS)
  }

  function handleBack() {
    cancelAutoAdvance()
    setDirection(-1)
    flow.back()
  }

  function handleNext() {
    if (isLast) {
      navigate("/quiz/contato")
      return
    }
    cancelAutoAdvance()
    setDirection(1)
    flow.next()
  }

  const offset = reduceMotion ? 0 : SLIDE_OFFSET_PX
  const slideVariants: Variants = {
    enter: (dir: Direction) => ({ x: dir * offset, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (dir: Direction) => ({ x: -dir * offset, opacity: 0 }),
  }

  return (
    <PublicShell>
      <div className="flex flex-1 flex-col gap-6 pt-6">
        <QuizProgress current={flow.currentIndex + 1} total={total} />

        <div className="flex-1 overflow-x-hidden">
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <motion.div
              key={questionId}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.25, ease: "easeOut" }}
            >
              <QuestionCard
                question={question}
                selectedOptionId={flow.answers[questionId]}
                onSelect={handleSelect}
              />
            </motion.div>
          </AnimatePresence>
        </div>

        <QuizNav
          isFirst={flow.currentIndex === 0}
          isLast={isLast}
          canAdvance={canAdvance}
          onBack={handleBack}
          onNext={handleNext}
        />
      </div>
    </PublicShell>
  )
}
