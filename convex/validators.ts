const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function cleanString(
  value: string,
  fieldName: string,
  opts: { min?: number; max?: number; allowEmpty?: boolean } = {}
): string {
  const trimmed = value.trim()
  const min = opts.min ?? (opts.allowEmpty ? 0 : 1)
  const max = opts.max ?? 500

  if (trimmed.length < min) {
    throw new Error(
      min === 1
        ? `${fieldName} is required.`
        : `${fieldName} must be at least ${min} characters.`
    )
  }
  if (trimmed.length > max) {
    throw new Error(`${fieldName} must be at most ${max} characters.`)
  }
  return trimmed
}

export function cleanEmail(value: string): string {
  const normalized = value.trim().toLowerCase()
  if (!normalized || normalized.length > 254 || !EMAIL_REGEX.test(normalized)) {
    throw new Error("Please provide a valid email address.")
  }
  return normalized
}

export function assertPositiveNumber(value: number, fieldName: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${fieldName} must be a positive number.`)
  }
}

export function assertNonNegativeNumber(
  value: number,
  fieldName: string
): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${fieldName} must be zero or greater.`)
  }
}
