import { motion, useReducedMotion } from "motion/react"
import { RefreshCw } from "lucide-react"
import { Navigate, useNavigate } from "react-router"

import { PublicShell } from "@/components/layout/public-shell"
import { AnswersSummary } from "@/components/quiz/answers-summary"
import { BAND_THEME, ScoreGauge } from "@/components/quiz/score-gauge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { RESULT_BANDS, type BandKey } from "@/contracts/common"
import { clearStoredResult, useStoredResult } from "@/hooks/use-submit-lead"
import { cn } from "@/lib/utils"

const ENTER_OFFSET_PX = 16

/** Score interval of each band, used only to draw the ruler (CLAUDE.md 2.3). */
const BAND_RANGE: Record<BandKey, { min: number; max: number }> = {
  ponto_de_partida: { min: 0, max: 30 },
  em_construcao: { min: 31, max: 55 },
  bom_caminho: { min: 56, max: 80 },
  reta_final: { min: 81, max: 100 },
}

export function ResultPage() {
  const navigate = useNavigate()
  const result = useStoredResult()
  const reduceMotion = useReducedMotion()

  if (!result) {
    return <Navigate to="/" replace />
  }

  const theme = BAND_THEME[result.band]

  function handleRestart() {
    clearStoredResult()
    navigate("/", { replace: true })
  }

  return (
    <PublicShell>
      <motion.div
        className="flex flex-1 flex-col gap-6 pt-6"
        initial={reduceMotion ? false : { opacity: 0, y: ENTER_OFFSET_PX }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      >
        <h1 className="text-2xl font-semibold tracking-tight">Seu diagnóstico</h1>

        <Card>
          <CardContent className="flex flex-col items-center gap-5 text-center">
            <ScoreGauge score={result.score} band={result.band} />
            <span className={cn("rounded-full px-4 py-1.5 text-sm font-semibold", theme.badge)}>
              {result.bandLabel}
            </span>
            <p className="text-lg leading-relaxed font-medium text-balance">{result.message}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold tracking-tight">Faixas de pontuação</h2>
            <ol aria-label="Faixas de pontuação" className="flex gap-1">
              {RESULT_BANDS.map((band) => {
                const isCurrent = band.key === result.band
                const range = BAND_RANGE[band.key]
                return (
                  <li
                    key={band.key}
                    aria-current={isCurrent ? "true" : undefined}
                    className="flex min-w-0 flex-col gap-2"
                    style={{ flexGrow: range.max - range.min + 1, flexBasis: 0 }}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-2 rounded-full",
                        BAND_THEME[band.key].segment,
                        isCurrent ? "opacity-100" : "opacity-25",
                      )}
                    />
                    <span
                      className={cn(
                        "text-xs leading-tight",
                        isCurrent ? "font-semibold text-foreground" : "text-muted-foreground",
                      )}
                    >
                      {band.label}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {range.min}–{range.max}
                    </span>
                  </li>
                )
              })}
            </ol>
          </CardContent>
        </Card>

        <AnswersSummary answers={result.answers} />

        <Button size="lg" variant="outline" className="h-12 w-full" onClick={handleRestart}>
          <RefreshCw aria-hidden="true" />
          Refazer o quiz
        </Button>
      </motion.div>
    </PublicShell>
  )
}
