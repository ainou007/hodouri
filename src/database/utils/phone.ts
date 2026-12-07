/**
 * Normalizes a phone number for consistent storage and uniqueness checks.
 * Strips whitespace and formatting punctuation while preserving a leading '+'.
 */
export function normalizePhoneNumber(rawPhone: string): string {
  const trimmed = rawPhone.trim();
  if (!trimmed) {
    throw new Error('Phone number cannot be empty.');
  }

  const hasPlus = trimmed.startsWith('+');
  const digitsOnly = trimmed.replace(/\D/g, '');
  if (digitsOnly.length < 6) {
    throw new Error('Phone number must contain at least 6 digits.');
  }

  if (hasPlus) {
    return `+${digitsOnly}`;
  }

  if (digitsOnly.startsWith('00') && digitsOnly.length > 8) {
    return `+${digitsOnly.slice(2)}`;
  }

  return digitsOnly;
}

export function nowIsoString(): string {
  return new Date().toISOString();
}
