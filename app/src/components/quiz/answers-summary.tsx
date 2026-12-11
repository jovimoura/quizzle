import { Check } from "lucide-react"

import type { LeadResultAnswer } from "@/contracts/lead"
import { Card, CardContent } from "@/components/ui/card"

interface AnswersSummaryProps {
  answers: LeadResultAnswer[]
}

/** Numbered list of the questions and the option chosen for each one. */
export function AnswersSummary({ answers }: AnswersSummaryProps) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold tracking-tight">Suas respostas</h2>
        <ol className="list-decimal space-y-4 pl-5 marker:font-semibold marker:text-muted-foreground">
          {answers.map((answer) => (
            <li key={answer.questionId} className="pl-1">
              <p className="font-medium leading-snug">{answer.question}</p>
              <p className="mt-1 flex items-start gap-2 text-sm leading-snug text-primary">
                <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{answer.option}</span>
              </p>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  )
}
