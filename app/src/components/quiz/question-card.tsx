import { useEffect, useId, useRef } from "react"

import { OptionItem } from "@/components/quiz/option-item"
import type { QuizQuestion } from "@/contracts/quiz"

interface QuestionCardProps {
  question: QuizQuestion
  selectedOptionId: string | undefined
  /** `viaKeyboard` is true when the change came from arrow keys, so the parent can skip auto-advance. */
  onSelect: (optionId: string, viaKeyboard: boolean) => void
}

/**
 * One question as a labelled radiogroup. Mounted once per question (the parent keys it by id),
 * so focusing the title on mount moves screen reader focus to the new question.
 */
export function QuestionCard({ question, selectedOptionId, onSelect }: QuestionCardProps) {
  const titleId = useId()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const keyboardRef = useRef(false)

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true })
  }, [])

  const options = [...question.options].sort((a, b) => a.position - b.position)

  return (
    <section className="flex flex-col gap-5">
      <h2
        id={titleId}
        ref={titleRef}
        tabIndex={-1}
        className="text-xl leading-snug font-semibold text-balance outline-none sm:text-2xl"
      >
        {question.text}
      </h2>
      <div
        role="radiogroup"
        aria-labelledby={titleId}
        className="flex flex-col gap-3"
        onKeyDown={() => {
          keyboardRef.current = true
        }}
        onPointerDown={() => {
          keyboardRef.current = false
        }}
      >
        {options.map((option) => (
          <OptionItem
            key={option.id}
            option={option}
            name={`question-${question.id}`}
            checked={option.id === selectedOptionId}
            onSelect={(optionId) => {
              onSelect(optionId, keyboardRef.current)
              keyboardRef.current = false
            }}
          />
        ))}
      </div>
    </section>
  )
}
