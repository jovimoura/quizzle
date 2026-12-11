import { Progress } from "@/components/ui/progress"

interface QuizProgressProps {
  /** 1-based index of the current question. */
  current: number
  total: number
}

export function QuizProgress({ current, total }: QuizProgressProps) {
  const percent = total > 0 ? (current / total) * 100 : 0

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium text-muted-foreground">
        Pergunta {current} de {total}
      </p>
      <Progress value={percent} aria-label="Progresso do quiz" />
    </div>
  )
}
