// Brazilian phone helpers (pure, no database access). See CLAUDE.md section 2.4.

/** Removes every non-digit character. */
export function normalizePhone(input: string): string {
  return input.replace(/\D/g, '');
}

/**
 * Accepts only digit-only strings with 10 digits (landline) or 11 digits (mobile).
 * DDD (first 2 digits) must start with 1-9 (rejects 01, 00, 0X).
 * Mobile numbers (11 digits) must have 9 as the third digit.
 */
export function isValidBrazilianPhone(digits: string): boolean {
  if (!/^\d+$/.test(digits)) {
    return false;
  }

  if (digits.length !== 10 && digits.length !== 11) {
    return false;
  }

  if (!/^[1-9]{2}/.test(digits)) {
    return false;
  }

  if (digits.length === 11 && digits[2] !== '9') {
    return false;
  }

  return true;
}

/**
 * Formats digits for display: `(11) 91234-5678` (11 digits) or `(11) 3123-4567` (10 digits).
 * Input that does not have 10 or 11 digits is returned as its digits only.
 */
export function formatPhone(digits: string): string {
  const onlyDigits = normalizePhone(digits);

  if (onlyDigits.length === 11) {
    return `(${onlyDigits.slice(0, 2)}) ${onlyDigits.slice(2, 7)}-${onlyDigits.slice(7)}`;
  }

  if (onlyDigits.length === 10) {
    return `(${onlyDigits.slice(0, 2)}) ${onlyDigits.slice(2, 6)}-${onlyDigits.slice(6)}`;
  }

  return onlyDigits;
}
