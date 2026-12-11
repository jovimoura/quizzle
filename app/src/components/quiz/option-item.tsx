import { Check } from "lucide-react"

import type { QuizOption } from "@/contracts/quiz"
import { cn } from "@/lib/utils"

interface OptionItemProps {
  option: QuizOption
  /** Shared by every option of the same question so the browser treats them as one radio group. */
  name: string
  checked: boolean
  onSelect: (optionId: string) => void
}

/** Whole card is the click target. The native radio input keeps keyboard and screen reader semantics. */
export function OptionItem({ option, name, checked, onSelect }: OptionItemProps) {
  return (
    <label
      className={cn(
        "flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 bg-card px-4 py-3 text-base transition-colors",
        "has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/30",
        checked ? "border-primary bg-primary/10" : "border-border hover:border-primary/40",
      )}
    >
      <input
        type="radio"
        name={name}
        value={option.id}
        checked={checked}
        onChange={() => onSelect(option.id)}
        className="sr-only"
      />
      <span className="flex-1 leading-snug">{option.text}</span>
      <span
        aria-hidden="true"
        className={cn(
          "flex size-6 shrink-0 items-center justify-center rounded-full border-2",
          checked ? "border-primary bg-primary text-primary-foreground" : "border-border",
        )}
      >
        {checked && <Check className="size-4" />}
      </span>
    </label>
  )
}
