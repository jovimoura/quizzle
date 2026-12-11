import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2, Lock } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import { Link, useNavigate } from "react-router"
import { toast } from "sonner"

import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  leadFormSchema,
  type LeadAnswerPayload,
  type LeadFormInput,
  type LeadFormOutput,
} from "@/contracts/lead"
import { useSubmitLead } from "@/hooks/use-submit-lead"
import { maskPhoneInput } from "@/lib/format"
import { ApiError } from "@/services/api-client"

const LEAD_FIELDS = ["name", "email", "phone"] as const
type LeadField = (typeof LEAD_FIELDS)[number]

const UNEXPECTED_ERROR_MESSAGE = "Erro inesperado. Tente novamente."
const RATE_LIMIT_MESSAGE = "Muitas tentativas. Aguarde um minuto e tente novamente."
const REVIEW_ANSWERS_ACTION = "Revisar respostas"

function isLeadField(value: unknown): value is LeadField {
  return typeof value === "string" && (LEAD_FIELDS as readonly string[]).includes(value)
}

interface LeadFormProps {
  /** Answers in the `POST /leads` format, taken from the quiz flow. */
  answers: LeadAnswerPayload[]
}

/** Lead capture form shown after the last question. Submits and navigates to `/resultado`. */
export function LeadForm({ answers }: LeadFormProps) {
  const navigate = useNavigate()
  const submitLead = useSubmitLead()
  const form = useForm<LeadFormInput, unknown, LeadFormOutput>({
    resolver: zodResolver(leadFormSchema),
    mode: "onTouched",
    defaultValues: { name: "", email: "", phone: "" },
  })
  const { errors } = form.formState

  function handleSubmitError(error: Error) {
    if (!(error instanceof ApiError)) {
      toast.error(UNEXPECTED_ERROR_MESSAGE)
      return
    }

    if (error.status === 400) {
      let hasFieldIssue = false
      for (const issue of error.issues ?? []) {
        const field = issue.path[0]
        if (isLeadField(field)) {
          hasFieldIssue = true
          form.setError(field, { type: "server", message: issue.message })
        }
      }
      if (!hasFieldIssue) {
        toast.error(error.message, {
          action: { label: REVIEW_ANSWERS_ACTION, onClick: () => navigate("/quiz") },
        })
      }
      return
    }

    if (error.status === 429) {
      toast.error(RATE_LIMIT_MESSAGE)
      return
    }

    toast.error(error.message)
  }

  function onSubmit(values: LeadFormOutput) {
    submitLead.mutate(
      { ...values, answers },
      {
        onSuccess: () => {
          navigate("/resultado", { replace: true })
        },
        onError: handleSubmitError,
      },
    )
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Nome completo</Label>
        <Input
          id="name"
          autoComplete="name"
          className="h-12"
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? "name-error" : undefined}
          {...form.register("name")}
        />
        {errors.name ? (
          <p id="name-error" className="text-sm text-destructive">
            {errors.name.message}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="email">E-mail</Label>
        <Input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          className="h-12"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? "email-error" : undefined}
          {...form.register("email")}
        />
        {errors.email ? (
          <p id="email-error" className="text-sm text-destructive">
            {errors.email.message}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="phone">Telefone com DDD</Label>
        <Controller
          name="phone"
          control={form.control}
          render={({ field }) => (
            <Input
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              className="h-12"
              name={field.name}
              ref={field.ref}
              onBlur={field.onBlur}
              value={field.value}
              onChange={(event) => field.onChange(maskPhoneInput(event.target.value))}
              aria-invalid={errors.phone ? true : undefined}
              aria-describedby={errors.phone ? "phone-error" : undefined}
            />
          )}
        />
        {errors.phone ? (
          <p id="phone-error" className="text-sm text-destructive">
            {errors.phone.message}
          </p>
        ) : null}
      </div>

      <p className="flex items-start gap-2 text-xs text-muted-foreground">
        <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        <span>Usamos seus dados só para te enviar o diagnóstico. Não compartilhamos com terceiros.</span>
      </p>

      <Button
        type="submit"
        size="lg"
        className="h-12 w-full"
        disabled={submitLead.isPending}
        aria-busy={submitLead.isPending}
      >
        {submitLead.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        Ver meu resultado
      </Button>

      <Link
        to="/quiz"
        className={buttonVariants({ variant: "ghost", className: "h-11 w-full" })}
      >
        Voltar às perguntas
      </Link>
    </form>
  )
}
