import type { DivisibilityRule } from '../types';

export function formatPosition(
  position: number,
  rules: readonly DivisibilityRule[],
  exactOverrides: Readonly<Record<string, string>> = {}
): string {
  if (!Number.isInteger(position)) {
    throw new Error(`Position must be an integer, received ${position}`);
  }
  if (position <= 0) {
    return String(position);
  }

  const overrideKey = String(position);
  if (Object.hasOwn(exactOverrides, overrideKey)) {
    return exactOverrides[overrideKey];
  }

  let output = '';
  for (const rule of rules) {
    if (position % rule.divisor === 0) {
      output += rule.label;
    }
  }

  return output || String(position);
}
