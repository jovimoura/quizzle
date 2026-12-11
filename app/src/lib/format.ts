const DATE_TIME_FORMATTER = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
})

/**
 * Progressive phone mask for inputs. Keeps at most 11 digits.
 * "11912345678" → "(11) 91234-5678"; "1123456789" → "(11) 1234-5678".
 */
export function maskPhoneInput(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11)
  if (digits.length === 0) return ""
  if (digits.length <= 2) return `(${digits}`

  const ddd = digits.slice(0, 2)
  const number = digits.slice(2)
  // 11-digit mobile numbers use a 5/4 split, 10-digit landlines use 4/4.
  const splitAt = digits.length > 10 ? 5 : 4
  if (number.length <= splitAt) return `(${ddd}) ${number}`
  return `(${ddd}) ${number.slice(0, splitAt)}-${number.slice(splitAt)}`
}

/** Display format for a stored phone (digits only). Returns the input unchanged if it is not 10 or 11 digits. */
export function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, "")
  if (digits.length !== 10 && digits.length !== 11) return value
  return maskPhoneInput(digits)
}

/** pt-BR date and time in America/Sao_Paulo, for ISO 8601 strings from the API. */
export function formatDateTime(isoDateTime: string): string {
  return DATE_TIME_FORMATTER.format(new Date(isoDateTime))
}
