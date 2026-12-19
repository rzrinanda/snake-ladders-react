import type { DiceConfig } from './types';

export type DiceValidationResult =
  | { valid: true; value: number }
  | { valid: false; error: string };

const CANONICAL_POSITIVE_INTEGER = /^[1-9]\d*$/;

export function validateDiceInput(
  rawValue: string,
  dice: DiceConfig
): DiceValidationResult {
  const trimmed = rawValue.trim();

  if (trimmed.length === 0) {
    return {
      valid: false,
      error: `Enter an exact integer from ${dice.min} to ${dice.max}.`,
    };
  }

  if (!CANONICAL_POSITIVE_INTEGER.test(trimmed)) {
    return {
      valid: false,
      error: `Enter an exact integer from ${dice.min} to ${dice.max} without decimals, signs, or leading zeros.`,
    };
  }

  const value = Number(trimmed);
  if (!Number.isSafeInteger(value) || value < dice.min || value > dice.max) {
    return {
      valid: false,
      error: `Number must be between ${dice.min} and ${dice.max}.`,
    };
  }

  return { valid: true, value };
}
