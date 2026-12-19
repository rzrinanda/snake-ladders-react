import { describe, expect, it } from 'vitest';
import { formatPosition } from '../../src/domain';
import { defaultGameConfig } from '../../src/infrastructure/defaultConfig';

const { rules, exactOverrides } = defaultGameConfig.positionFormat;

describe('formatPosition', () => {
  it('returns raw numeric string for 0 and negative integers', () => {
    expect(formatPosition(0, rules, exactOverrides)).toBe('0');
    expect(formatPosition(-5, rules, exactOverrides)).toBe('-5');
  });

  it('applies exact override before divisibility rules', () => {
    expect(formatPosition(9, rules, exactOverrides)).toBe('huzz');
  });

  it('formats key default squares according to the locked rules', () => {
    const expected: ReadonlyArray<readonly [number, string]> = [
      [1, '1'],
      [2, '2'],
      [3, 'foo'],
      [4, 'baz'],
      [5, 'bar'],
      [6, 'foo'],
      [7, 'jazz'],
      [8, 'baz'],
      [10, 'bar'],
      [12, 'foobaz'],
      [14, 'jazz'],
      [15, 'foobar'],
      [18, 'foohuzz'],
      [20, 'bazbar'],
      [21, 'foojazz'],
      [27, 'foohuzz'],
      [28, 'bazjazz'],
      [35, 'barjazz'],
      [36, 'foobazhuzz'],
      [42, 'foojazz'],
      [45, 'foobarhuzz'],
      [54, 'foohuzz'],
      [60, 'foobazbar'],
      [63, 'foojazzhuzz'],
      [70, 'barjazz'],
      [72, 'foobazhuzz'],
      [81, 'foohuzz'],
      [84, 'foobazjazz'],
      [90, 'foobarhuzz'],
      [99, 'foohuzz'],
      [100, 'bazbar'],
    ];

    for (const [position, label] of expected) {
      expect(formatPosition(position, rules, exactOverrides)).toBe(label);
    }
  });

  it('supports a custom 3 and 5 rule subset without default rules', () => {
    const customRules = [
      { divisor: 3, label: 'foo' },
      { divisor: 5, label: 'bar' },
    ];

    expect(formatPosition(3, customRules)).toBe('foo');
    expect(formatPosition(5, customRules)).toBe('bar');
    expect(formatPosition(9, customRules)).toBe('foo');
    expect(formatPosition(15, customRules)).toBe('foobar');
    expect(formatPosition(7, customRules)).toBe('7');
  });

  it('throws on non-integer positions', () => {
    expect(() => formatPosition(2.5, rules, exactOverrides)).toThrow(/integer/i);
    expect(() => formatPosition(Number.NaN, rules, exactOverrides)).toThrow(/integer/i);
  });

  it('normalizes -0, ignores prototype keys on exactOverrides, and formats high-combination squares', () => {
    expect(formatPosition(-0, rules, exactOverrides)).toBe('0');
    expect(formatPosition(105, rules, exactOverrides)).toBe('foobarjazz');
    expect(formatPosition(180, rules, exactOverrides)).toBe('foobazbarhuzz');
    expect(formatPosition(1260, rules, exactOverrides)).toBe('foobazbarjazzhuzz');

    const inherited = Object.create({ '3': 'inherited' }) as Record<string, string>;
    expect(formatPosition(3, rules, inherited)).toBe('foo');
  });
});
