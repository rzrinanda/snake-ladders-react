import { describe, expect, it } from 'vitest';
import { validateDiceInput } from '../src/engine/validation';

const defaultDice = { min: 1, max: 6 };

describe('validateDiceInput', () => {
  it('accepts exact integers 1 through 6 and trims surrounding whitespace', () => {
    for (let value = 1; value <= 6; value += 1) {
      expect(validateDiceInput(String(value), defaultDice)).toEqual({
        valid: true,
        value,
      });
    }

    expect(validateDiceInput('  4  ', defaultDice)).toEqual({
      valid: true,
      value: 4,
    });
  });

  it('rejects leading zeros, empty strings, whitespace, out-of-range, and malformed inputs', () => {
    const invalidInputs = [
      '',
      '   ',
      '0',
      '03',
      '7',
      '-2',
      '+2',
      '2.5',
      'abc',
      '1e1',
      '1 2',
      '9007199254740992',
      '0x3',
      '0o3',
      '0b11',
      '1_0',
      '３',
      '٣',
      '³',
      '3\u200B',
    ];

    for (const raw of invalidInputs) {
      const result = validateDiceInput(raw, defaultDice);
      expect(result.valid).toBe(false);
    }
  });

  it('enforces a custom dice range', () => {
    const customDice = { min: 2, max: 12 };

    expect(validateDiceInput('1', customDice).valid).toBe(false);
    expect(validateDiceInput('2', customDice)).toEqual({ valid: true, value: 2 });
    expect(validateDiceInput('12', customDice)).toEqual({ valid: true, value: 12 });
    expect(validateDiceInput('13', customDice).valid).toBe(false);
  });
});
