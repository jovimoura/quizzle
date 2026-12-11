import { useEffect, useState } from "react"
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform } from "motion/react"

import type { BandKey } from "@/contracts/common"

/** Visual tokens per result band. Colors live here; the labels and messages come from the API. */
export const BAND_THEME: Record<BandKey, { stroke: string; badge: string; segment: string }> = {
  ponto_de_partida: {
    stroke: "stroke-rose-500",
    badge: "bg-rose-100 text-rose-800",
    segment: "bg-rose-500",
  },
  em_construcao: {
    stroke: "stroke-amber-500",
    badge: "bg-amber-100 text-amber-900",
    segment: "bg-amber-500",
  },
  bom_caminho: {
    stroke: "stroke-sky-500",
    badge: "bg-sky-100 text-sky-800",
    segment: "bg-sky-500",
  },
  reta_final: {
    stroke: "stroke-emerald-500",
    badge: "bg-emerald-100 text-emerald-800",
    segment: "bg-emerald-500",
  },
}

const RADIUS = 52
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const ARC_DURATION_S = 1.2

interface ScoreGaugeProps {
  /** Integer 0..100, computed by the backend. */
  score: number
  band: BandKey
}

/** Circular gauge with an animated arc and a counter from 0 to `score`. */
export function ScoreGauge({ score, band }: ScoreGaugeProps) {
  const reduceMotion = useReducedMotion()
  const target = score / 100

  // 0..1 progress drives both the arc and the displayed number.
  const progress = useMotionValue(0)
  const dashArray = useTransform(progress, (value) => `${value * CIRCUMFERENCE} ${CIRCUMFERENCE}`)
  const [displayScore, setDisplayScore] = useState(0)

  useMotionValueEvent(progress, "change", (value) => {
    setDisplayScore(Math.round(value * 100))
  })

  useEffect(() => {
    if (reduceMotion) {
      progress.set(target)
      return
    }
    const controls = animate(progress, target, { duration: ARC_DURATION_S, ease: "easeOut" })
    return () => controls.stop()
  }, [progress, target, reduceMotion])

  return (
    <div
      role="img"
      aria-label={`Pontuação ${score} de 100`}
      className="relative size-48 shrink-0"
    >
      <svg viewBox="0 0 120 120" className="size-full" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r={RADIUS}
          fill="none"
          strokeWidth="10"
          className="stroke-slate-200"
        />
        <motion.circle
          cx="60"
          cy="60"
          r={RADIUS}
          fill="none"
          strokeWidth="10"
          transform="rotate(-90 60 60)"
          className={BAND_THEME[band].stroke}
          style={{ strokeDasharray: dashArray }}
        />
      </svg>
      <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-5xl leading-none font-semibold tabular-nums">{displayScore}</span>
        <span className="mt-1 text-sm text-muted-foreground">de 100</span>
      </div>
    </div>
  )
}
