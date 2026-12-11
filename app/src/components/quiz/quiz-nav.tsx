import { ArrowLeft, ArrowRight, Flag } from "lucide-react"

import { Button } from "@/components/ui/button"

interface QuizNavProps {
  isFirst: boolean
  isLast: boolean
  canAdvance: boolean
  onBack: () => void
  onNext: () => void
}

/** Bottom navigation pinned to the viewport edge on mobile, within thumb reach. */
export function QuizNav({ isFirst, isLast, canAdvance, onBack, onNext }: QuizNavProps) {
  return (
    <nav
      aria-label="Navegação do quiz"
      className="sticky bottom-0 -mx-4 mt-auto flex gap-3 border-t bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur supports-[backdrop-filter]:bg-background/80"
    >
      <Button variant="outline" size="lg" className="h-12 flex-1" onClick={onBack} disabled={isFirst}>
        <ArrowLeft aria-hidden="true" />
        Voltar
      </Button>
      <Button size="lg" className="h-12 flex-1" onClick={onNext} disabled={!canAdvance}>
        {isLast ? "Ver meu resultado" : "Próxima"}
        {isLast ? <Flag aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
      </Button>
    </nav>
  )
}
