import { parsePhoneNumber, isValidPhoneNumber } from 'libphonenumber-js';

export function normalizePhoneNumber(phoneNumber: string): string | null {
  try {
    // Remove all non-digit characters except +
    let cleaned = phoneNumber.trim().replace(/[^\d+]/g, '');
    
    // If it doesn't start with +, try to parse it
    if (!cleaned.startsWith('+')) {
      cleaned = '+' + cleaned;
    }

    // Validate and parse
    if (isValidPhoneNumber(cleaned)) {
      const parsed = parsePhoneNumber(cleaned);
      return parsed.number; // Returns E.164 format
    }

    return null;
  } catch (error) {
    return null;
  }
}

export function deduplicateNumbers(numbers: string[]): string[] {
  const normalized = new Map<string, string>();
  
  for (const number of numbers) {
    const norm = normalizePhoneNumber(number);
    if (norm && !normalized.has(norm)) {
      normalized.set(norm, number);
    }
  }
  
  return Array.from(normalized.keys());
}
