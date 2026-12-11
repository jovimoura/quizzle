import { describe, expect, it } from "vitest"
import { leadFormSchema, type LeadFormInput } from "./lead"

const validInput: LeadFormInput = {
  name: "Maria Silva",
  email: "maria@example.com",
  phone: "(11) 91234-5678",
}

function errorMessages(input: Partial<LeadFormInput>): string[] {
  const result = leadFormSchema.safeParse({ ...validInput, ...input })
  if (result.success) return []
  return result.error.issues.map((issue) => issue.message)
}

describe("leadFormSchema", () => {
  it("accepts a valid lead and keeps only digits in phone", () => {
    const result = leadFormSchema.safeParse(validInput)
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.phone).toBe("11912345678")
    }
  })

  it("trims and lowercases the e-mail and trims the name", () => {
    const result = leadFormSchema.parse({
      name: "  Maria Silva  ",
      email: "  Maria@Example.COM ",
      phone: "1134567890",
    })
    expect(result.name).toBe("Maria Silva")
    expect(result.email).toBe("maria@example.com")
    expect(result.phone).toBe("1134567890")
  })

  it("accepts 10-digit landline numbers", () => {
    expect(errorMessages({ phone: "(11) 3456-7890" })).toEqual([])
  })

  it("rejects names shorter than 3 characters after trim", () => {
    expect(errorMessages({ name: "  Al " })).toContain(
      "O nome deve ter pelo menos 3 caracteres.",
    )
  })

  it("rejects names longer than 120 characters", () => {
    expect(errorMessages({ name: "a".repeat(121) })).toContain(
      "O nome deve ter no máximo 120 caracteres.",
    )
  })

  it("rejects names without at least 2 letters", () => {
    expect(errorMessages({ name: "12 3" })).toContain("Informe um nome válido.")
  })

  it("rejects invalid e-mails", () => {
    expect(errorMessages({ email: "maria@" })).toContain("Informe um e-mail válido.")
  })

  it("rejects e-mails longer than 254 characters", () => {
    const longEmail = `${"a".repeat(249)}@x.com`
    expect(longEmail.length).toBe(255)
    expect(errorMessages({ email: longEmail })).toContain(
      "O e-mail deve ter no máximo 254 caracteres.",
    )
  })

  it("rejects phones with fewer or more than 10 or 11 digits", () => {
    expect(errorMessages({ phone: "119123456" })).toContain(
      "O telefone deve ter 10 ou 11 dígitos, com DDD.",
    )
    expect(errorMessages({ phone: "119123456789" })).toContain(
      "O telefone deve ter 10 ou 11 dígitos, com DDD.",
    )
  })

  it("rejects DDD starting with zero", () => {
    expect(errorMessages({ phone: "01912345678" })).toContain("DDD inválido.")
  })

  it("rejects 11-digit numbers whose 3rd digit is not 9", () => {
    expect(errorMessages({ phone: "11812345678" })).toContain(
      "Celular inválido: o 3º dígito deve ser 9.",
    )
  })

  it("requires the phone", () => {
    expect(errorMessages({ phone: "" })).toContain("Informe seu telefone.")
  })
})
