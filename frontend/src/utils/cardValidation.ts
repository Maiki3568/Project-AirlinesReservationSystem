/**
 * Client-side card validation (Luhn check, brand detection, expiry, CVV) and idempotency key helpers.
 * Mirrors backend SimulatedPaymentGateway rules without persisting raw card data.
 */
import { PaymentCardInput } from '../types';

export type CardBrand = 'Visa' | 'Mastercard' | 'Amex' | 'Card';

export function passesLuhn(rawDigits: string): boolean {
  const digits = rawDigits.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let alternate = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i]);
    if (alternate) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alternate = !alternate;
  }
  return sum % 10 === 0;
}

export function detectCardBrand(rawDigits: string): CardBrand {
  const digits = rawDigits.replace(/\D/g, '');
  if (digits.startsWith('4')) return 'Visa';
  if (digits.startsWith('34') || digits.startsWith('37')) return 'Amex';
  if (digits.length >= 2) {
    const p2 = Number(digits.slice(0, 2));
    if (p2 >= 51 && p2 <= 55) return 'Mastercard';
  }
  if (digits.length >= 4) {
    const p4 = Number(digits.slice(0, 4));
    if (p4 >= 2221 && p4 <= 2720) return 'Mastercard';
  }
  return 'Card';
}

export function formatCardNumberDisplay(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 19);
  const brand = detectCardBrand(digits);
  if (brand === 'Amex') {
    const p1 = digits.slice(0, 4);
    const p2 = digits.slice(4, 10);
    const p3 = digits.slice(10, 15);
    return [p1, p2, p3].filter(Boolean).join(' ');
  }
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function formatExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function validateCardInput(input: PaymentCardInput): string | null {
  if (!input.cardholderName.trim() || input.cardholderName.trim().length < 2) {
    return 'Cardholder name is required.';
  }

  const digits = input.cardNumber.replace(/\D/g, '');
  if (!passesLuhn(digits)) {
    return 'Invalid card number (failed Luhn check).';
  }

  const brand = detectCardBrand(digits);
  const validLength =
    brand === 'Visa'
      ? digits.length === 13 || digits.length === 16 || digits.length === 19
      : brand === 'Mastercard'
      ? digits.length === 16
      : brand === 'Amex'
      ? digits.length === 15
      : digits.length >= 13 && digits.length <= 19;

  if (!validLength) {
    return `Invalid card number length for ${brand}.`;
  }

  const parts = input.cardExpiry.trim().split('/');
  if (parts.length !== 2) {
    return 'Card expiry must be in MM/YY format.';
  }
  const month = Number(parts[0]);
  const yearNum = Number(parts[1]);
  if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(yearNum) || parts[1].length !== 2) {
    return 'Card expiry must be a valid MM/YY date.';
  }
  const fullYear = 2000 + yearNum;
  const now = new Date();
  if (fullYear < now.getUTCFullYear() || (fullYear === now.getUTCFullYear() && month < now.getUTCMonth() + 1)) {
    return 'Card has expired.';
  }

  const cvvDigits = input.cvv.replace(/\D/g, '');
  const expectedCvv = brand === 'Amex' ? 4 : 3;
  if (cvvDigits.length !== expectedCvv) {
    return `CVV must be ${expectedCvv} digits for ${brand}.`;
  }

  return null;
}

export function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
